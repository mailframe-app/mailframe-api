import { Injectable } from '@nestjs/common'

import { AnalyticsRepository } from '../repositories/analytics.repository'
import { DateRangeParams, ErrorTopItem } from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

interface ErrorsTopParams extends DateRangeParams {
	limit?: number
}

export interface ErrorsTopResult {
	period: {
		from: string
		to: string
	}
	items: ErrorTopItem[]
}

@Injectable()
export class GetErrorsTopUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly dateRangeUtil: DateRangeUtil,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(params: ErrorsTopParams): Promise<ErrorsTopResult> {
		try {
			// Парсинг и валидация диапазона дат
			const dateRange = this.dateRangeUtil.parseDateRange(
				params.from,
				params.to
			)

			// Ограничение на количество элементов в топе
			const lim = Math.max(1, Math.min(50, params.limit ?? 10))

			// Получение данных из репозитория
			const [failedLogs, totalFailed] = await Promise.all([
				this.analyticsRepository.getFailedLogs(
					params.userId,
					dateRange
				),
				this.analyticsRepository.getFailedLogsCount(
					params.userId,
					dateRange
				)
			])

			// Если нет данных, возвращаем пустой результат
			if (totalFailed === 0) {
				return {
					period: this.dateRangeUtil.formatDateRange(dateRange),
					items: []
				}
			}

			// Агрегация данных по сообщениям об ошибках
			const map = new Map<
				string,
				{ count: number; lastAt: Date | null }
			>()
			for (const log of failedLogs) {
				const msg = (log.errorMessage as string) || 'Unknown error'
				const entry = map.get(msg)
				if (!entry) {
					map.set(msg, { count: 1, lastAt: log.sentAt ?? null })
				} else {
					entry.count += 1
					if (
						log.sentAt &&
						(!entry.lastAt || log.sentAt > entry.lastAt)
					)
						entry.lastAt = log.sentAt
				}
			}

			// Формирование и сортировка результата
			const items: ErrorTopItem[] = Array.from(map.entries())
				.map(([message, v]) => ({
					message,
					count: v.count,
					share: totalFailed > 0 ? v.count / totalFailed : 0,
					lastAt: v.lastAt
				}))
				.sort((a, b) => b.count - a.count)
				.slice(0, lim)

			return {
				period: this.dateRangeUtil.formatDateRange(dateRange),
				items
			}
		} catch (error) {
			return this.errorHandler.handleErrorsTopError(error, {
				userId: params.userId,
				from: params.from,
				to: params.to,
				limit: params.limit
			})
		}
	}
}
