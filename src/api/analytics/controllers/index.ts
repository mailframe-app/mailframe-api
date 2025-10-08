import { EngagementDistributionController } from './EngagementDistribution.controller'
import { ErrorsTopController } from './ErrorsTop.controller'
import { FunnelController } from './Funnel.controller'
import { SendingPerformanceController } from './SendingPerformance.controller'
import { SummaryController } from './Summary.controller'
import { TimeseriesController } from './Timeseries.controller'

export const ANALYTICS_CONTROLLERS = [
	ErrorsTopController,
	FunnelController,
	SummaryController,
	TimeseriesController,
	EngagementDistributionController,
	SendingPerformanceController
]
