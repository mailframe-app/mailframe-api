import { Injectable } from '@nestjs/common'

import { AnalyticsRepository } from '../repositories/analytics.repository'
import { DateRangeParams } from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

export interface FunnelResult {
	period: {
		from: string
		to: string
	}
	recipients: number
	sent: number
	opens: number
	clicks: number
	unsubs: number
	failed: number
}

@Injectable()
export class GetFunnelUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly dateRangeUtil: DateRangeUtil,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(params: DateRangeParams): Promise<FunnelResult> {
		try {
			// Парсинг и валидация диапазона дат
			const dateRange = this.dateRangeUtil.parseDateRange(
				params.from,
				params.to
			)

			// Получение данных из репозитория
			const funnelData = await this.analyticsRepository.getFunnelData(
				params.userId,
				dateRange
			)

			// Форматирование результата
			return {
				period: this.dateRangeUtil.formatDateRange(dateRange),
				recipients: Number(funnelData.recipients || 0),
				sent: Number(funnelData.sent || 0),
				opens: Number(funnelData.opens || 0),
				clicks: Number(funnelData.clicks || 0),
				unsubs: Number(funnelData.unsubs || 0),
				failed: Number(funnelData.failed || 0)
			}
		} catch (error) {
			return this.errorHandler.handleFunnelError(error, {
				userId: params.userId,
				from: params.from,
				to: params.to
			})
		}
	}
}
