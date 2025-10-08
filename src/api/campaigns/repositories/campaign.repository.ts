import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { ListCampaignsQueryDto } from '../dtos/list-campaigns-query.dto'
import {
	CampaignOrderByClause,
	CampaignWhereClause
} from '../types/campaign.types'

/**
 * Репозиторий для работы с кампаниями
 * Абстрагирует доступ к данным и содержит методы для работы с ними
 */
@Injectable()
export class CampaignRepository {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Получает количество кампаний по заданным условиям
	 * @param where Условия фильтрации
	 * @returns Количество кампаний
	 */
	async count(where: CampaignWhereClause): Promise<number> {
		return this.prisma.campaign.count({ where })
	}

	/**
	 * Получает список кампаний с пагинацией и сортировкой
	 * @param where Условия фильтрации
	 * @param orderBy Параметры сортировки
	 * @param skip Смещение для пагинации
	 * @param take Количество записей для пагинации
	 * @returns Список кампаний
	 */
	async findMany(
		where: CampaignWhereClause,
		orderBy: CampaignOrderByClause,
		skip: number,
		take: number
	) {
		return this.prisma.campaign.findMany({
			where,
			orderBy,
			skip,
			take,
			select: {
				id: true,
				name: true,
				status: true,
				subject: true,
				scheduledAt: true,
				sentAt: true,
				createdAt: true,
				updatedAt: true,
				contactGroup: {
					select: {
						id: true,
						name: true
					}
				}
			}
		})
	}

	/**
	 * Получает аналитику для списка кампаний
	 * @param campaignIds Массив ID кампаний
	 * @returns Аналитика кампаний
	 */
	async findAnalyticsForCampaigns(campaignIds: string[]) {
		return this.prisma.campaignAnalytics.findMany({
			where: {
				campaignId: {
					in: campaignIds
				}
			},
			select: {
				campaignId: true,
				recipientsCount: true,
				sentCount: true,
				opensCount: true,
				clicksCount: true
			}
		})
	}

	/**
	 * Строит условия фильтрации на основе параметров запроса
	 * @param userId ID пользователя
	 * @param query Параметры запроса
	 * @returns Условия фильтрации для Prisma
	 */
	buildWhereClause(
		userId: string,
		query: ListCampaignsQueryDto
	): CampaignWhereClause {
		const where: CampaignWhereClause = { userId }

		// Фильтрация по статусам
		if (query.status) {
			if (Array.isArray(query.status)) {
				where.status = {
					in: query.status
				}
			} else {
				where.status = query.status
			}
		}

		// Поиск по названию
		if (query.search) {
			where.name = {
				contains: query.search,
				mode: 'insensitive'
			}
		}

		// Фильтрация по дате создания
		if (query.from || query.to) {
			where.createdAt = {}
			if (query.from) where.createdAt.gte = new Date(query.from)
			if (query.to) where.createdAt.lte = new Date(query.to)
		}

		return where
	}
}
