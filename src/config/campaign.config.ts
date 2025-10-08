import { ConfigService } from '@nestjs/config'

export type CampaignSenderConfig = {
	attempts: number
	backoffMs: number
	backoffType: 'fixed' | 'exponential'
	concurrency: number
	batchSize: number
	messageRate: number
	sendConcurrency: number
	defaultDelayMs: number
	removeOnComplete: number
	removeOnFail: boolean
}

export function getCampaignSenderConfig(
	configService: ConfigService
): CampaignSenderConfig {
	return {
		attempts: Number(configService.get<number>('CAMPAIGN_ATTEMPTS')) || 3,
		backoffMs:
			Number(configService.get<number>('CAMPAIGN_BACKOFF_MS')) || 2000,
		backoffType:
			(configService.get<string>('CAMPAIGN_BACKOFF_TYPE') as
				| 'fixed'
				| 'exponential') || 'exponential',
		concurrency:
			Number(configService.get<number>('CAMPAIGN_CONCURRENCY')) || 5,
		batchSize:
			Number(configService.get<number>('CAMPAIGN_BATCH_SIZE')) || 100,
		messageRate:
			Number(configService.get<number>('CAMPAIGN_MESSAGE_RATE')) || 10,
		sendConcurrency:
			Number(configService.get<number>('CAMPAIGN_SEND_CONCURRENCY')) || 5,
		defaultDelayMs:
			Number(configService.get<number>('CAMPAIGN_DELAY_MS')) || 0,
		removeOnComplete:
			Number(configService.get<number>('CAMPAIGN_REMOVE_ON_COMPLETE')) ||
			1000,
		removeOnFail:
			Boolean(configService.get<boolean>('CAMPAIGN_REMOVE_ON_FAIL')) ||
			false
	}
}
