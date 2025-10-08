import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GetCampaignLogsQueryDto } from '../dtos/get-campaign-logs-query.dto'

@Injectable()
export class GetCampaignLogsUseCase {
	constructor(private readonly prisma: PrismaService) {}

	public async execute(
		id: string,
		userId: string,
		query: GetCampaignLogsQueryDto
	) {
		const campaign = await this.prisma.campaign.findUnique({
			where: { id },
			select: { id: true, userId: true }
		})
		if (!campaign) throw new NotFoundException('Кампания не найдена')
		if (campaign.userId !== userId)
			throw new ForbiddenException('Нет доступа к кампании')

		const where: any = { campaignId: id }
		if (query.status) where.status = query.status
		const page = query.page ?? 1
		const limit = query.limit ?? 25
		const skip = (page - 1) * limit

		const [total, items] = await this.prisma.$transaction([
			this.prisma.emailLog.count({ where }),
			this.prisma.emailLog.findMany({
				where,
				orderBy: [{ status: 'asc' }, { sentAt: 'desc' }],
				skip,
				take: limit,
				select: {
					id: true,
					status: true,
					errorMessage: true,
					sentAt: true,
					openedAt: true,
					clickedAt: true,
					contact: { select: { email: true } }
				}
			})
		])

		return {
			page,
			limit,
			total,
			items: items.map(i => ({
				id: i.id,
				status: i.status,
				errorMessage: i.errorMessage,
				sentAt: i.sentAt,
				openedAt: i.openedAt,
				clickedAt: i.clickedAt,
				email: i.contact.email
			}))
		}
	}
}
