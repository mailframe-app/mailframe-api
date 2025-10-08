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
export class RetryFailedUseCase {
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
		if (campaign.status === 'SENDING')
			throw new ConflictException('Кампания уже отправляется')

		const failedCount = await this.prisma.emailLog.count({
			where: { campaignId: id, status: 'FAILED' }
		})
		if (failedCount === 0)
			throw new ConflictException(
				'Нет FAILED логов для повторной отправки'
			)

		await this.prisma.campaign.update({
			where: { id },
			data: { status: 'QUEUED' }
		})
		await this.campaignsQueue.add('send-campaign', {
			campaignId: id,
			retryFailed: true
		})

		this.logger.info(
			{ campaignId: id, userId, failedCount },
			'Campaign queued for retrying FAILED emails'
		)
		return { success: true, queued: true, failedCount }
	}
}
