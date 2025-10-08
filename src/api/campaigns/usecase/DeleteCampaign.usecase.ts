import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { JobType, Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CampaignValidator } from '../utils/campaign-validator.util'
import { CampaignErrorHandler } from '../utils/error-handler.util'

interface CampaignJobData {
	campaignId: string
	[key: string]: any
}

@Injectable()
export class DeleteCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly validator: CampaignValidator,
		private readonly errorHandler: CampaignErrorHandler,
		@InjectQueue('campaigns') private readonly campaignsQueue: Queue
	) {}

	public async execute(id: string, userId: string): Promise<void> {
		try {
			// Проверяем доступ к кампании и что она в статусе DRAFT или CANCELED
			await this.validator.validateCampaignAccess(id, userId, [
				'DRAFT',
				'CANCELED'
			])

			// Удаляем связанные задачи из очереди
			const jobTypes: JobType[] = ['waiting', 'delayed']
			const jobs = await this.campaignsQueue.getJobs(jobTypes, 0, -1)
			for (const job of jobs) {
				const jobData = job.data as CampaignJobData
				if (jobData?.campaignId === id) {
					await job.remove()
				}
			}

			// Удаляем кампанию и связанные данные в транзакции
			await this.prisma.$transaction([
				this.prisma.emailLog.deleteMany({ where: { campaignId: id } }),
				this.prisma.campaignAnalytics.deleteMany({
					where: { campaignId: id }
				}),
				this.prisma.campaign.delete({ where: { id } })
			])

			this.logger.info({ campaignId: id, userId }, 'Campaign deleted')
		} catch (error) {
			this.errorHandler.handleDeleteError(error, {
				campaignId: id,
				userId
			})
		}
	}
}
