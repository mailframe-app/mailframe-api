import { InjectQueue } from '@nestjs/bullmq'
import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class ScheduleCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		@InjectQueue('campaigns') private readonly campaignsQueue: Queue
	) {}

	public async execute(id: string, userId: string, scheduledAtIso: string) {
		const scheduledAt = new Date(scheduledAtIso)
		if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
			throw new BadRequestException(
				'scheduledAt должен быть будущим временем'
			)
		}

		const campaign = await this.prisma.campaign.findUnique({
			where: { id },
			select: {
				id: true,
				status: true,
				userId: true,
				templateId: true,
				subject: true,
				smtpSettingsId: true,
				contactGroupId: true
			}
		})
		if (!campaign) throw new NotFoundException('Кампания не найдена')
		if (campaign.userId !== userId)
			throw new ForbiddenException('Нет доступа к кампании')
		if (campaign.status !== 'DRAFT')
			throw new ConflictException(
				'Планирование доступно только из статуса DRAFT'
			)

		// Проверяем обязательные поля
		if (
			!campaign.templateId ||
			!campaign.subject ||
			!campaign.smtpSettingsId ||
			!campaign.contactGroupId
		) {
			throw new ConflictException(
				'Для планирования необходимо указать templateId, subject, smtpSettingsId, contactGroupId'
			)
		}

		const smtp = await this.prisma.smtpSettings.findFirst({
			where: { id: campaign.smtpSettingsId, userId }
		})
		if (!smtp)
			throw new ForbiddenException(
				'Нет доступа к указанным SMTP настройкам'
			)
		const group = await this.prisma.contactGroup.findFirst({
			where: { id: campaign.contactGroupId, userId }
		})
		if (!group)
			throw new ForbiddenException(
				'Нет доступа к указанной группе контактов'
			)
		const template = await this.prisma.emailTemplate.findFirst({
			where: { id: campaign.templateId }
		})
		if (!template) throw new NotFoundException('Шаблон не найден')
		if (template.userId !== userId) {
			throw new ForbiddenException('Нет доступа к указанному шаблону')
		}

		await this.prisma.campaign.update({
			where: { id },
			data: {
				status: 'SCHEDULED',
				scheduledAt,
				templateName: template.name,
				templateHtml: template.bodyHtml ?? '',
				variableMapping: template.variableMapping ?? undefined
			}
		})

		const delay = Math.max(0, scheduledAt.getTime() - Date.now())
		await this.campaignsQueue.add(
			'send-campaign',
			{ campaignId: id },
			{ delay }
		)

		this.logger.info(
			{ campaignId: id, userId, scheduledAt },
			'Campaign scheduled'
		)
		return { success: true }
	}
}
