import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { CAMPAIGNS_CONTROLLERS } from './controllers'
import { CAMPAIGNS_PROVIDERS } from './providers/campaigns.providers'
import { CampaignHtmlService } from './services/campaign-html.service'
import { CampaignSenderProcessor } from './services/campaign-sender.processor'
import { HtmlTrackingService } from './services/html-tracking.service'
import { CAMPAIGNS_USECASES } from './usecase'

@Module({
	imports: [
		PrismaModule,
		ConfigModule,
		BullModule.registerQueueAsync({
			name: 'campaigns',
			imports: [ConfigModule],
			useFactory: (config: ConfigService) => ({
				defaultJobOptions: {
					attempts:
						Number(config.get<number>('CAMPAIGN_ATTEMPTS')) || 5,
					backoff: {
						type:
							(config.get<string>('CAMPAIGN_BACKOFF_TYPE') as
								| 'fixed'
								| 'exponential') || 'exponential',
						delay:
							Number(config.get<number>('CAMPAIGN_BACKOFF_MS')) ||
							5000
					},
					removeOnComplete:
						Number(
							config.get<number>('CAMPAIGN_REMOVE_ON_COMPLETE')
						) || 1000,
					removeOnFail:
						Boolean(
							config.get<boolean>('CAMPAIGN_REMOVE_ON_FAIL')
						) || false,
					delay: Number(config.get<number>('CAMPAIGN_DELAY_MS')) || 0
				}
			}),
			inject: [ConfigService]
		})
	],
	controllers: CAMPAIGNS_CONTROLLERS,
	providers: [
		...CAMPAIGNS_USECASES,
		...CAMPAIGNS_PROVIDERS,
		CampaignHtmlService,
		HtmlTrackingService,
		CampaignSenderProcessor
	]
})
export class CampaignsModule {}
