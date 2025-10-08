import { Injectable } from '@nestjs/common'

import {
	TimeseriesBucket,
	TimeseriesMetric
} from '../dtos/get-timeseries-query.dto'
import { AnalyticsRepository } from '../repositories/analytics.repository'
import { DateRangeParams, TimeseriesPoint } from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

interface TimeseriesParams extends DateRangeParams {
	metric: TimeseriesMetric
	bucket: TimeseriesBucket
	campaignId?: string
}

export interface TimeseriesResult {
	metric: TimeseriesMetric
	bucket: TimeseriesBucket
	points: TimeseriesPoint[]
}

@Injectable()
export class GetTimeseriesUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly dateRangeUtil: DateRangeUtil,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(params: TimeseriesParams): Promise<TimeseriesResult> {
		try {
			// Парсинг и валидация диапазона дат
			const dateRange = this.dateRangeUtil.parseDateRange(
				params.from,
				params.to
			)

			// Select field based on metric
			const field: 'sentAt' | 'openedAt' | 'clickedAt' =
				params.metric === TimeseriesMetric.SENT
					? 'sentAt'
					: params.metric === TimeseriesMetric.OPENED
						? 'openedAt'
						: 'clickedAt'

			// Получение данных из репозитория
			const logs = await this.analyticsRepository.getTimeseriesLogs(
				params.userId,
				dateRange,
				field,
				params.campaignId
			)

			// Bucketize in memory
			const bucketize = (d: Date): string => {
				const dt = new Date(d)
				if (params.bucket === TimeseriesBucket.HOUR) {
					dt.setUTCMinutes(0, 0, 0)
				} else {
					dt.setUTCHours(0, 0, 0, 0)
				}
				return dt.toISOString()
			}

			const pointsMap = new Map<string, number>()
			for (const r of logs) {
				const value: Date | null =
					field === 'sentAt'
						? r.sentAt
						: field === 'openedAt'
							? r.openedAt
							: r.clickedAt
				if (!value) continue
				const key = bucketize(value)
				pointsMap.set(key, (pointsMap.get(key) || 0) + 1)
			}

			const points = Array.from(pointsMap.entries())
				.map(([t, value]) => ({ t, value }))
				.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0))

			return {
				metric: params.metric,
				bucket: params.bucket,
				points
			}
		} catch (error) {
			return this.errorHandler.handleTimeseriesError(error, {
				userId: params.userId,
				from: params.from,
				to: params.to,
				metric: params.metric,
				bucket: params.bucket,
				campaignId: params.campaignId
			})
		}
	}
}
