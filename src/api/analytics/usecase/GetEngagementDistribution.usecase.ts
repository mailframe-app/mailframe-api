import { Injectable } from '@nestjs/common'

import { AnalyticsRepository } from '../repositories/analytics.repository'
import {
	AnalyticsBaseParams,
	EngagementBin,
	EngagementDistribution
} from '../types/analytics.types'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'

export interface EngagementDistributionParams extends AnalyticsBaseParams {
	bins?: number
}

@Injectable()
export class GetEngagementDistributionUseCase {
	constructor(
		private readonly analyticsRepository: AnalyticsRepository,
		private readonly errorHandler: AnalyticsErrorHandler
	) {}

	public async execute(
		params: EngagementDistributionParams
	): Promise<EngagementDistribution> {
		try {
			// Определение количества бинов с ограничениями
			const bins = Math.max(2, Math.min(100, params.bins ?? 20))

			// Получение данных из репозитория
			const { minMax, total, contacts } =
				await this.analyticsRepository.getEngagementDistribution(
					params.userId
				)

			const min = minMax._min.engagementScore ?? 0
			const max = minMax._max.engagementScore ?? 0

			// Если нет данных или все значения одинаковые, возвращаем пустой результат
			if (total === 0 || min === max) {
				return { min, max, bins: [] }
			}

			// Расчет ширины бина
			const width = (max - min) / bins
			const counts = Array.from({ length: bins }, () => 0)

			// Распределение контактов по бинам
			for (const r of contacts) {
				const v = r.engagementScore
				let idx = Math.floor((v - min) / width)
				if (idx >= bins) idx = bins - 1
				if (idx < 0) idx = 0
				counts[idx] += 1
			}

			// Формирование результата
			const result: EngagementBin[] = counts.map((count, i) => ({
				range: [
					Math.round(min + i * width),
					Math.round(min + (i + 1) * width)
				],
				count
			}))

			return { min, max, bins: result }
		} catch (error) {
			return this.errorHandler.handleEngagementDistributionError(error, {
				userId: params.userId,
				bins: params.bins
			})
		}
	}
}
