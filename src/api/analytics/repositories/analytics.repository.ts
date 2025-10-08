import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import {
	CampaignAnalyticsAggregation,
	DateRange,
	FunnelAggregation
} from '../types/analytics.types'

/**
 * Репозиторий для работы с данными аналитики
 */
@Injectable()
export class AnalyticsRepository {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Получает агрегированные данные для воронки по кампаниям пользователя за период
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @returns Агрегированные данные воронки
	 */
	async getFunnelData(
		userId: string,
		dateRange: DateRange
	): Promise<FunnelAggregation> {
		const rows = await this.prisma.$queryRaw<FunnelAggregation[]>`
      WITH c AS (
        SELECT id
        FROM campaigns
        WHERE user_id = ${userId}
          AND sent_at IS NOT NULL
          AND sent_at BETWEEN ${dateRange.from} AND ${dateRange.to}
      )
      SELECT
        COALESCE(SUM(ca.recipients_count), 0)::bigint AS recipients,
        COALESCE(SUM(ca.sent_count), 0)::bigint AS sent,
        COALESCE(SUM(ca.failed_count), 0)::bigint AS failed,
        COALESCE(SUM(ca.opens_count), 0)::bigint AS opens,
        COALESCE(SUM(ca.clicks_count), 0)::bigint AS clicks,
        COALESCE(SUM(ca.unsubscribes_count), 0)::bigint AS unsubs
      FROM c
      LEFT JOIN campaign_analytics ca ON ca.campaign_id = c.id;
    `
		return rows[0] || ({} as FunnelAggregation)
	}

	/**
	 * Получает агрегированные данные для сводки по кампаниям пользователя за период
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @returns Агрегированные данные сводки
	 */
	async getSummaryData(
		userId: string,
		dateRange: DateRange
	): Promise<CampaignAnalyticsAggregation> {
		const rows = await this.prisma.$queryRaw<
			CampaignAnalyticsAggregation[]
		>`
      WITH c AS (
        SELECT id
        FROM campaigns
        WHERE user_id = ${userId}
          AND sent_at IS NOT NULL
          AND sent_at BETWEEN ${dateRange.from} AND ${dateRange.to}
      )
      SELECT
        COUNT(*)::bigint AS campaigns,
        COALESCE(SUM(ca.recipients_count), 0)::bigint AS recipients,
        COALESCE(SUM(ca.sent_count), 0)::bigint AS sent,
        COALESCE(SUM(ca.failed_count), 0)::bigint AS failed,
        COALESCE(SUM(ca.opens_count), 0)::bigint AS opens,
        COALESCE(SUM(ca.clicks_count), 0)::bigint AS clicks,
        COALESCE(SUM(ca.unsubscribes_count), 0)::bigint AS unsubs
      FROM c
      LEFT JOIN campaign_analytics ca ON ca.campaign_id = c.id;
    `
		return rows[0] || ({} as CampaignAnalyticsAggregation)
	}

	/**
	 * Получает количество контактов пользователя (не удаленных)
	 * @param userId - ID пользователя
	 * @returns Количество контактов
	 */
	async getContactsCount(userId: string): Promise<number> {
		return this.prisma.contact.count({
			where: { userId, isDeleted: false }
		})
	}

	/**
	 * Получает общее количество кампаний пользователя
	 * @param userId - ID пользователя
	 * @returns Количество кампаний
	 */
	async getCampaignsCount(userId: string): Promise<number> {
		return this.prisma.campaign.count({ where: { userId } })
	}

	/**
	 * Получает логи отправки с ошибками за период
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @returns Массив логов с ошибками
	 */
	async getFailedLogs(
		userId: string,
		dateRange: DateRange
	): Promise<Array<{ errorMessage: string | null; sentAt: Date | null }>> {
		// Сначала получаем ID кампаний пользователя за период
		const campaigns = await this.prisma.campaign.findMany({
			where: {
				userId,
				sentAt: { gte: dateRange.from, lte: dateRange.to }
			},
			select: { id: true }
		})
		const campaignIds = campaigns.map(c => c.id)

		if (campaignIds.length === 0) {
			return []
		}

		// Затем получаем логи с ошибками для этих кампаний
		return this.prisma.emailLog.findMany({
			where: {
				status: 'FAILED',
				errorMessage: { not: null },
				campaignId: { in: campaignIds }
			},
			select: { errorMessage: true, sentAt: true }
		})
	}

	/**
	 * Получает количество логов со статусом FAILED за период
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @returns Количество проваленных отправок
	 */
	async getFailedLogsCount(
		userId: string,
		dateRange: DateRange
	): Promise<number> {
		const campaigns = await this.prisma.campaign.findMany({
			where: {
				userId,
				sentAt: { gte: dateRange.from, lte: dateRange.to }
			},
			select: { id: true }
		})
		const campaignIds = campaigns.map(c => c.id)

		if (campaignIds.length === 0) {
			return 0
		}

		return this.prisma.emailLog.count({
			where: { status: 'FAILED', campaignId: { in: campaignIds } }
		})
	}

	/**
	 * Получает логи отправки для временных рядов
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @param field - Поле для фильтрации (sentAt, openedAt, clickedAt)
	 * @param campaignId - Опциональный ID кампании
	 * @returns Массив логов
	 */
	async getTimeseriesLogs(
		userId: string,
		dateRange: DateRange,
		field: 'sentAt' | 'openedAt' | 'clickedAt',
		campaignId?: string
	): Promise<
		Array<{
			sentAt: Date | null
			openedAt: Date | null
			clickedAt: Date | null
		}>
	> {
		const where: any = {
			campaign: { userId },
			[field]: { gte: dateRange.from, lte: dateRange.to }
		}

		if (campaignId) {
			where.campaignId = campaignId
		}

		return this.prisma.emailLog.findMany({
			where,
			select: { sentAt: true, openedAt: true, clickedAt: true }
		})
	}

	/**
	 * Получает данные о распределении engagementScore
	 * @param userId - ID пользователя
	 * @returns Объект с min, max значениями и массивом контактов с их engagementScore
	 */
	async getEngagementDistribution(userId: string): Promise<{
		minMax: {
			_min: { engagementScore: number | null }
			_max: { engagementScore: number | null }
		}
		total: number
		contacts: Array<{ engagementScore: number }>
	}> {
		const [minMax, total, contacts] = await Promise.all([
			this.prisma.contact.aggregate({
				where: { userId, isDeleted: false },
				_min: { engagementScore: true },
				_max: { engagementScore: true }
			}),
			this.prisma.contact.count({ where: { userId, isDeleted: false } }),
			this.prisma.contact.findMany({
				where: { userId, isDeleted: false },
				select: { engagementScore: true }
			})
		])

		return { minMax, total, contacts }
	}

	/**
	 * Получает логи отправки для анализа производительности отправки
	 * @param userId - ID пользователя
	 * @param dateRange - Диапазон дат
	 * @returns Массив логов с датами отправки
	 */
	async getSendingPerformanceLogs(
		userId: string,
		dateRange: DateRange
	): Promise<Array<{ sentAt: Date | null }>> {
		return this.prisma.emailLog.findMany({
			where: {
				status: 'SENT',
				sentAt: { gte: dateRange.from, lte: dateRange.to },
				campaign: { userId }
			},
			select: { sentAt: true }
		})
	}
}
