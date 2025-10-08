import { GetEngagementDistributionUseCase } from './GetEngagementDistribution.usecase'
import { GetErrorsTopUseCase } from './GetErrorsTop.usecase'
import { GetFunnelUseCase } from './GetFunnel.usecase'
import { GetSendingPerformanceUseCase } from './GetSendingPerformance.usecase'
import { GetSummaryUseCase } from './GetSummary.usecase'
import { GetTimeseriesUseCase } from './GetTimeseries.usecase'

export const ANALYTICS_USECASES = [
	GetErrorsTopUseCase,
	GetFunnelUseCase,
	GetSummaryUseCase,
	GetTimeseriesUseCase,
	GetEngagementDistributionUseCase,
	GetSendingPerformanceUseCase
]
