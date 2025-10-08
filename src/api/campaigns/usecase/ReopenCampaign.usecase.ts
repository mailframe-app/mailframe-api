import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class ReopenCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger
	) {}

	public async execute(id: string, userId: string) {
		const campaign = await this.prisma.campaign.findUnique({
			where: { id }
		})
		if (!campaign) throw new NotFoundException('Кампания не найдена')
		if (campaign.userId !== userId)
			throw new ForbiddenException('Нет доступа к кампании')
		if (campaign.status !== 'CANCELED')
			throw new ConflictException(
				'Reopen доступен только из статуса CANCELED'
			)

		await this.prisma.campaign.update({
			where: { id },
			data: { status: 'DRAFT', sentAt: null }
		})
		this.logger.info(
			{ campaignId: id, userId },
			'Campaign reopened to DRAFT'
		)
		return { success: true }
	}
}
