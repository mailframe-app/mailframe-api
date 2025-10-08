import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CampaignStatsDto } from '../dtos/campaign-stats.dto'

@Injectable()
export class GetCampaignStatsUseCase {
	constructor(private readonly prisma: PrismaService) {}

	public async execute(
		id: string,
		userId: string,
		errorsLimit = 5
	): Promise<CampaignStatsDto> {
		const campaign = await this.prisma.campaign.findUnique({
			where: { id },
			select: { id: true, userId: true }
		})
		if (!campaign) throw new NotFoundException('Кампания не найдена')
		if (campaign.userId !== userId)
			throw new ForbiddenException('Нет доступа к кампании')

		const stats = await this.prisma.campaignAnalytics.upsert({
			where: { campaignId: id },
			update: {},
			create: {
				campaignId: id,
				recipientsCount: 0,
				sentCount: 0,
				failedCount: 0,
				opensCount: 0,
				clicksCount: 0,
				unsubscribesCount: 0
			}
		})

		// Агрегация топ ошибок по EmailLog.errorMessage для FAILED
		const failedTotal = stats.failedCount
		let errorsTop = [] as {
			message: string
			count: number
			share: number
			lastAt: Date | null
		}[]
		if (failedTotal > 0) {
			const rows = await this.prisma.$queryRaw<
				Array<{
					message: string | null
					count: bigint
					last_at: Date | null
				}>
			>`
				SELECT error_message as message, COUNT(*)::bigint as count, MAX(sent_at) as last_at
				FROM email_logs
				WHERE campaign_id = ${id} AND status = 'FAILED' AND error_message IS NOT NULL
				GROUP BY error_message
				ORDER BY COUNT(*) DESC
				LIMIT ${errorsLimit}
			`
			errorsTop = rows.map(r => ({
				message: r.message || 'Unknown error',
				count: Number(r.count),
				share: failedTotal > 0 ? Number(r.count) / failedTotal : 0,
				lastAt: r.last_at ?? null
			}))
		}

		return {
			campaignId: stats.campaignId,
			recipientsCount: stats.recipientsCount,
			sentCount: stats.sentCount,
			failedCount: stats.failedCount,
			opensCount: stats.opensCount,
			clicksCount: stats.clicksCount,
			unsubscribesCount: stats.unsubscribesCount,
			createdAt: stats.createdAt,
			updatedAt: stats.updatedAt,
			errorsTop
		}
	}
}
