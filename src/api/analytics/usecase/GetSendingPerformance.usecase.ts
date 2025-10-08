import { Injectable } from '@nestjs/common'

import { SendingBucket } from '../dtos/get-sending-performance-query.dto'
import { AnalyticsRepository } from '../repositories/analytics.repository'
import {
	AnalyticsBaseParams,
	SendingPerformancePoint
} from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

interface SendingPerformanceParams extends AnalyticsBaseParams {
	bucket: SendingBucket
	from: string
	to: string
}

export interface SendingPerformanceResult {
	avgSendRatePerMin: number
	timeseries: SendingPerformancePoint[]
}

@Injectable()
export class GetSendingPerformanceUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly dateRangeUtil: DateRangeUtil,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(
		params: SendingPerformanceParams
	): Promise<SendingPerformanceResult> {
		try {
			// Парсинг и валидация диапазона дат
			const dateRange = this.dateRangeUtil.parseDateRange(
				params.from,
				params.to
			)

			// Получение данных из репозитория
			const logs =
				await this.analyticsRepository.getSendingPerformanceLogs(
					params.userId,
					dateRange
				)

			// Если нет данных, возвращаем пустой результат
			if (logs.length === 0) {
				return { avgSendRatePerMin: 0, timeseries: [] }
			}

			// Функция для группировки по временным бакетам
			const bucketize = (d: Date): string => {
				const dt = new Date(d)
				if (params.bucket === SendingBucket.HOUR)
					dt.setUTCMinutes(0, 0, 0)
				else dt.setUTCHours(0, 0, 0, 0)
				return dt.toISOString()
			}

			// Агрегация данных по бакетам
			const byBucket = new Map<string, number>()
			let minSent = logs[0].sentAt!
			let maxSent = logs[0].sentAt!

			for (const l of logs) {
				const t = l.sentAt!
				if (t < minSent) minSent = t
				if (t > maxSent) maxSent = t
				const key = bucketize(t)
				byBucket.set(key, (byBucket.get(key) || 0) + 1)
			}

			// Расчет средней скорости отправки
			const durationMinutes = Math.max(
				1,
				Math.floor((maxSent.getTime() - minSent.getTime()) / 60000)
			)
			const totalSent = logs.length
			const avgSendRatePerMin = totalSent / durationMinutes

			// Формирование временного ряда
			const timeseries: SendingPerformancePoint[] = Array.from(
				byBucket.entries()
			)
				.map(([t, sent]) => ({ t, sent }))
				.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0))

			return { avgSendRatePerMin, timeseries }
		} catch (error) {
			return this.errorHandler.handleSendingPerformanceError(error, {
				userId: params.userId,
				from: params.from,
				to: params.to,
				bucket: params.bucket
			})
		}
	}
}
