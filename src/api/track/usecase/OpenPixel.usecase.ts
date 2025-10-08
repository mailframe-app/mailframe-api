import { Injectable, NotFoundException } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class OpenPixelUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger
	) {}

	public async execute(logId: string): Promise<void> {
		// Проверим, что лог существует (для 404)
		const exists = await this.prisma.emailLog.findUnique({
			where: { id: logId },
			select: { id: true, campaignId: true, contactId: true }
		})
		if (!exists) throw new NotFoundException('Лог не найден')

		// Идемпотентное обновление openedAt
		const { count } = await this.prisma.emailLog.updateMany({
			where: { id: logId, openedAt: null },
			data: { openedAt: new Date() }
		})

		if (count === 1) {
			// Инкрементируем opensCount в аналитике кампании
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId: exists.campaignId },
				update: { opensCount: { increment: 1 } },
				create: {
					campaignId: exists.campaignId,
					recipientsCount: 0,
					sentCount: 0,
					failedCount: 0,
					opensCount: 1,
					clicksCount: 0
				}
			})
			// engagement: OPEN
			await this.prisma.contact.update({
				where: { id: exists.contactId },
				data: {
					engagementScore: {
						increment:
							Number(process.env.ENGAGEMENT_WEIGHT_OPEN) || 5
					},
					lastActivityAt: new Date()
				}
			})
		} else {
			this.logger.info(
				{ logId, campaignId: exists.campaignId },
				'Open already tracked (idempotent)'
			)
		}
	}
}
