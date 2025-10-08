import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GetCampaignCalendarQueryDto } from '../dtos/get-campaign-calendar-query.dto'

/**
 * Репозиторий для работы с календарем кампаний
 */
@Injectable()
export class CalendarRepository {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Получает количество кампаний по заданным условиям
	 * @param whereClause Условия фильтрации
	 * @returns Количество кампаний
	 */
	async count(whereClause: any): Promise<number> {
		return this.prisma.campaign.count({
			where: whereClause
		})
	}

	/**
	 * Получает список кампаний для календаря с пагинацией
	 * @param whereClause Условия фильтрации
	 * @param skip Смещение для пагинации
	 * @param take Количество записей для пагинации
	 * @returns Список кампаний для календаря
	 */
	async findManyForCalendar(whereClause: any, skip?: number, take?: number) {
		const query = {
			where: whereClause,
			select: {
				id: true,
				name: true,
				status: true,
				scheduledAt: true,
				sentAt: true,
				updatedAt: true
			}
		}

		// Добавляем пагинацию только если указаны параметры
		if (typeof skip === 'number') {
			query['skip'] = skip
		}

		if (typeof take === 'number') {
			query['take'] = take
		}

		return this.prisma.campaign.findMany(query)
	}

	/**
	 * Строит условие WHERE для запроса календаря
	 * @param userId ID пользователя
	 * @param statuses Массив статусов для фильтрации
	 * @param from Дата начала периода
	 * @param to Дата окончания периода
	 * @param query Дополнительные параметры запроса
	 * @returns Условие WHERE для Prisma
	 */
	buildWhereClause(
		userId: string,
		statuses: string[],
		from: Date,
		to: Date,
		query: GetCampaignCalendarQueryDto
	): any {
		const or: Array<Record<string, any>> = []

		const addBetween = (field: string) => ({
			[field]: { gte: from, lte: to }
		})
		if (statuses.includes('SCHEDULED'))
			or.push({ status: 'SCHEDULED', ...addBetween('scheduledAt') })
		if (statuses.includes('SENT'))
			or.push({ status: 'SENT', ...addBetween('sentAt') })
		if (statuses.includes('SENDING'))
			or.push({ status: 'SENDING', ...addBetween('updatedAt') })
		if (statuses.includes('QUEUED'))
			or.push({ status: 'QUEUED', ...addBetween('updatedAt') })
		if (statuses.includes('CANCELED'))
			or.push({ status: 'CANCELED', ...addBetween('updatedAt') })
		if (statuses.includes('DRAFT'))
			or.push({ status: 'DRAFT', ...addBetween('updatedAt') })

		const baseFilters: Record<string, any> = { userId }

		if (query.search)
			baseFilters.name = { contains: query.search, mode: 'insensitive' }
		if (query.contactGroupId)
			baseFilters.contactGroupId = query.contactGroupId
		if (query.templateId) baseFilters.templateId = query.templateId

		return or.length > 0 ? { AND: [baseFilters, { OR: or }] } : baseFilters
	}
}
