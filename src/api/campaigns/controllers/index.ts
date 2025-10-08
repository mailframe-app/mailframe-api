import { CancelCampaignController } from './CancelCampaign.controller'
import { CreateCampaignController } from './CreateCampaign.controller'
import { DeleteCampaignController } from './DeleteCampaign.controller'
import { GetCampaignController } from './GetCampaign.controller'
import { GetCampaignCalendarController } from './GetCampaignCalendar.controller'
import { GetCampaignLogsController } from './GetCampaignLogs.controller'
import { GetCampaignsController } from './GetCampaigns.controller'
import { GetCampaignStatsController } from './GetCampaignStats.controller'
import { ReopenCampaignController } from './ReopenCampaign.controller'
import { RetryFailedController } from './RetryFailed.controller'
import { ScheduleCampaignController } from './ScheduleCampaign.controller'
import { StartCampaignController } from './StartCampaign.controller'
import { UpdateCampaignController } from './UpdateCampaign.controller'

export const CAMPAIGNS_CONTROLLERS = [
	GetCampaignCalendarController,
	CreateCampaignController,
	UpdateCampaignController,
	GetCampaignsController,
	GetCampaignController,
	GetCampaignStatsController,
	GetCampaignLogsController,
	StartCampaignController,
	ScheduleCampaignController,
	RetryFailedController,
	CancelCampaignController,
	ReopenCampaignController,
	DeleteCampaignController
]
