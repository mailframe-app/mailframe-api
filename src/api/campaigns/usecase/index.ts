import { CancelCampaignUseCase } from './CancelCampaign.usecase'
import { CreateCampaignUseCase } from './CreateCampaign.usecase'
import { DeleteCampaignUseCase } from './DeleteCampaign.usecase'
import { GetCampaignUseCase } from './GetCampaign.usecase'
import { GetCampaignCalendarUseCase } from './GetCampaignCalendar.usecase'
import { GetCampaignLogsUseCase } from './GetCampaignLogs.usecase'
import { GetCampaignsUseCase } from './GetCampaigns.usecase'
import { GetCampaignStatsUseCase } from './GetCampaignStats.usecase'
import { ReopenCampaignUseCase } from './ReopenCampaign.usecase'
import { RetryFailedUseCase } from './RetryFailed.usecase'
import { ScheduleCampaignUseCase } from './ScheduleCampaign.usecase'
import { StartCampaignUseCase } from './StartCampaign.usecase'
import { UpdateCampaignUseCase } from './UpdateCampaign.usecase'

export const CAMPAIGNS_USECASES = [
	CreateCampaignUseCase,
	UpdateCampaignUseCase,
	GetCampaignsUseCase,
	GetCampaignUseCase,
	GetCampaignStatsUseCase,
	GetCampaignLogsUseCase,
	StartCampaignUseCase,
	ScheduleCampaignUseCase,
	RetryFailedUseCase,
	CancelCampaignUseCase,
	ReopenCampaignUseCase,
	DeleteCampaignUseCase,
	GetCampaignCalendarUseCase
]
