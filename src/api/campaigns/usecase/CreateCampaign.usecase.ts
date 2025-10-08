import { Injectable } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CreateCampaignDto } from '../dtos/create-campaign.dto'
import { CampaignValidator } from '../utils/campaign-validator.util'
import { CampaignErrorHandler } from '../utils/error-handler.util'

@Injectable()
export class CreateCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly validator: CampaignValidator,
		private readonly errorHandler: CampaignErrorHandler
	) {}

	public async execute(userId: string, dto: CreateCampaignDto) {
		try {
			// Проверяем доступ к связанным ресурсам, если они указаны в DTO
			if (dto.smtpSettingsId) {
				await this.validator.validateSmtpSettingsAccess(
					dto.smtpSettingsId,
					userId
				)
			}

			if (dto.contactGroupId) {
				await this.validator.validateContactGroupAccess(
					dto.contactGroupId,
					userId
				)
			}

			if (dto.templateId) {
				await this.validator.validateTemplateAccess(
					dto.templateId,
					userId
				)
			}

			const name = dto.name?.trim()
				? dto.name.trim()
				: this.generateDefaultName()

			const created = await this.prisma.campaign.create({
				data: {
					name,
					status: 'DRAFT',
					userId,
					// поля ниже добавляем только если пришли в dto
					...(dto.subject !== undefined
						? { subject: dto.subject }
						: {}),
					...(dto.scheduledAt
						? { scheduledAt: new Date(dto.scheduledAt) }
						: {}),
					...(dto.templateId ? { templateId: dto.templateId } : {}),
					...(dto.contactGroupId
						? { contactGroupId: dto.contactGroupId }
						: {}),
					...(dto.smtpSettingsId
						? { smtpSettingsId: dto.smtpSettingsId }
						: {})
				}
			})

			this.logger.info(
				{ campaignId: created.id, userId },
				'Campaign draft created'
			)
			return created
		} catch (error) {
			return this.errorHandler.handleCreateError(error, {
				userId,
				dto: { ...dto }
			})
		}
	}

	private generateDefaultName(): string {
		const now = new Date()
		const dd = String(now.getDate()).padStart(2, '0')
		const mm = String(now.getMonth() + 1).padStart(2, '0')
		const yyyy = String(now.getFullYear())
		return `Новая рассылка ${dd}.${mm}.${yyyy} г.`
	}
}
