import { Provider } from '@nestjs/common'

import { CalendarRepository } from '../repositories/calendar.repository'
import { CampaignRepository } from '../repositories/campaign.repository'
import { CampaignValidator } from '../utils/campaign-validator.util'
import { CampaignErrorHandler } from '../utils/error-handler.util'

export const CAMPAIGNS_PROVIDERS: Provider[] = [
	CampaignValidator,
	CampaignErrorHandler,
	CampaignRepository,
	CalendarRepository
]
