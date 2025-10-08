import { Provider } from '@nestjs/common'

import { AnalyticsRepository } from '../repositories/analytics.repository'
import { AnalyticsErrorHandler } from '../utils/analytics-error-handler.util'
import { DateRangeUtil } from '../utils/date-range.util'

/**
 * Провайдеры для модуля аналитики
 */
export const ANALYTICS_PROVIDERS: Provider[] = [
	DateRangeUtil,
	AnalyticsErrorHandler,
	AnalyticsRepository
]
