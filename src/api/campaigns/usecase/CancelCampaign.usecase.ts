import { InjectQueue } from '@nestjs/bullmq'
import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class CancelCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		@InjectQueue('campaigns') private readonly campaignsQueue: Queue
	) {}

	public async execute(id: string, userId: string) {
		const campaign = await this.prisma.campaign.findUnique({
			where: { id }
		})
		if (!campaign) throw new NotFoundException('Кампания не найдена')
		if (campaign.userId !== userId)
			throw new ForbiddenException('Нет доступа к кампании')

		// Разрешаем отмену до старта и во время отправки
		const cancelableStatuses = new Set([
			'DRAFT',
			'QUEUED',
			'SCHEDULED',
			'SENDING'
		])
		if (!cancelableStatuses.has(campaign.status)) {
			throw new ConflictException(
				`Отмена недоступна из статуса ${campaign.status}`
			)
		}

		// Удаляем ожидающие/задержанные задачи этой кампании из очереди
		const types: any = ['waiting', 'delayed']
		const jobs = await this.campaignsQueue.getJobs(types, 0, -1)
		for (const job of jobs) {
			if ((job.data as any)?.campaignId === id) {
				await job.remove()
			}
		}

		await this.prisma.campaign.update({
			where: { id },
			data: { status: 'CANCELED' }
		})
		this.logger.info({ campaignId: id, userId }, 'Campaign canceled')
		return { success: true }
	}
}
