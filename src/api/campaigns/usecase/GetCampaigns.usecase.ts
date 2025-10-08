import { Injectable } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { ListCampaignsQueryDto } from '../dtos/list-campaigns-query.dto'
import { CampaignRepository } from '../repositories/campaign.repository'
import { CampaignErrorHandler } from '../utils/error-handler.util'

@Injectable()
export class GetCampaignsUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly errorHandler: CampaignErrorHandler,
		private readonly campaignRepository: CampaignRepository
	) {}

	public async execute(userId: string, query: ListCampaignsQueryDto) {
		try {
			// Строим условия фильтрации
			const where = this.campaignRepository.buildWhereClause(
				userId,
				query
			)

			// Параметры пагинации и сортировки
			const page = query.page ?? 1
			const limit = query.limit ?? 25
			const skip = (page - 1) * limit
			const sortBy = query.sortBy ?? 'createdAt'
			const sortOrder = query.sortOrder ?? 'desc'
			const orderBy = { [sortBy]: sortOrder }

			// Получаем количество записей
			const total = await this.campaignRepository.count(where)

			// Получаем список кампаний
			const campaigns = await this.campaignRepository.findMany(
				where,
				orderBy,
				skip,
				limit
			)

			// Получаем ID кампаний для загрузки аналитики
			const campaignIds = campaigns.map(c => c.id)

			// Загружаем аналитику для полученных кампаний
			const analyticsData =
				await this.campaignRepository.findAnalyticsForCampaigns(
					campaignIds
				)

			// Создаем Map для быстрого доступа к аналитике по ID кампании
			const analyticsMap = new Map(
				analyticsData.map(item => [item.campaignId, item])
			)

			// Формируем итоговый список с данными аналитики
			const items = campaigns.map(campaign => {
				const analytics = analyticsMap.get(campaign.id)
				const recipientsCount = analytics?.recipientsCount ?? 0
				const sentCount = analytics?.sentCount ?? 0
				const opensCount = analytics?.opensCount ?? 0
				const clicksCount = analytics?.clicksCount ?? 0
				const openRate = sentCount > 0 ? opensCount / sentCount : 0
				const clickRate = sentCount > 0 ? clicksCount / sentCount : 0

				return {
					id: campaign.id,
					name: campaign.name,
					status: campaign.status,
					subject: campaign.subject,
					createdAt: campaign.createdAt,
					sentAt: campaign.sentAt,
					scheduledAt: campaign.scheduledAt,
					updatedAt: campaign.updatedAt,
					recipientsCount,
					sentCount,
					opensCount,
					clicksCount,
					openRate,
					clickRate,
					group: campaign.contactGroup
						? {
								id: campaign.contactGroup.id,
								name: campaign.contactGroup.name
							}
						: null
				}
			})

			this.logger.debug(
				{ userId, query, totalCampaigns: total },
				'Campaigns list fetched'
			)
			return { page, limit, total, items }
		} catch (error) {
			return this.errorHandler.handleGetError(error, {
				userId,
				query: { ...query }
			})
		}
	}
}
