import { Injectable } from '@nestjs/common'

import { AnalyticsRepository } from '../repositories/analytics.repository'
import {
	DateRangeParams,
	SummaryRates,
	SummaryTotals
} from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

export interface SummaryResult {
	period: {
		from: string
		to: string
	}
	totals: SummaryTotals
	rates: SummaryRates
}

@Injectable()
export class GetSummaryUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly dateRangeUtil: DateRangeUtil,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(params: DateRangeParams): Promise<SummaryResult> {
		try {
			// Парсинг и валидация диапазона дат
			const dateRange = this.dateRangeUtil.parseDateRange(
				params.from,
				params.to
			)

			// Получение данных из репозитория
			const summaryData = await this.analyticsRepository.getSummaryData(
				params.userId,
				dateRange
			)

			// Получение глобальных тоталов
			const [contactsTotal, campaignsTotal] = await Promise.all([
				this.analyticsRepository.getContactsCount(params.userId),
				this.analyticsRepository.getCampaignsCount(params.userId)
			])

			// Преобразование данных
			const campaigns = Number(summaryData.campaigns || 0)
			const recipients = Number(summaryData.recipients || 0)
			const sent = Number(summaryData.sent || 0)
			const failed = Number(summaryData.failed || 0)
			const opens = Number(summaryData.opens || 0)
			const clicks = Number(summaryData.clicks || 0)
			const unsubs = Number(summaryData.unsubs || 0)

			// Расчет производных метрик
			const rates: SummaryRates = {
				deliveryRate: sent / Math.max(recipients, 1),
				openRate: opens / Math.max(sent, 1),
				ctr: clicks / Math.max(sent, 1),
				clickToOpen: clicks / Math.max(opens, 1),
				unsubRate: unsubs / Math.max(sent, 1),
				failRate: failed / Math.max(recipients, 1)
			}

			const round4 = (n: number) => Math.round(n * 10000) / 10000

			// Формирование результата
			const totals: SummaryTotals = {
				recipients,
				sent,
				failed,
				opens,
				clicks,
				unsubs,
				campaigns,
				contactsTotal,
				campaignsTotal
			}

			return {
				period: this.dateRangeUtil.formatDateRange(dateRange),
				totals,
				rates: {
					deliveryRate: round4(rates.deliveryRate),
					openRate: round4(rates.openRate),
					ctr: round4(rates.ctr),
					clickToOpen: round4(rates.clickToOpen),
					unsubRate: round4(rates.unsubRate),
					failRate: round4(rates.failRate)
				}
			}
		} catch (error) {
			return this.errorHandler.handleSummaryError(error, {
				userId: params.userId,
				from: params.from,
				to: params.to
			})
		}
	}
}
