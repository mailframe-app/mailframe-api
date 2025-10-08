import { ConfigService } from '@nestjs/config'

export type EngagementConfig = {
	weightSent: number
	weightOpen: number
	weightClick: number
	weightHardFail: number
	weightSoftFail: number
	unsubReset: boolean
	weightUnsub: number
	decay: {
		enabled: boolean
		cron: string
		percent: number
		minScore: number
		maxDelta: number
		activeOnly: boolean
		batchSize: number
	}
}

export function getEngagementConfig(config: ConfigService): EngagementConfig {
	return {
		weightSent: Number(config.get<number>('ENGAGEMENT_WEIGHT_SENT')) || 1,
		weightOpen: Number(config.get<number>('ENGAGEMENT_WEIGHT_OPEN')) || 5,
		weightClick:
			Number(config.get<number>('ENGAGEMENT_WEIGHT_CLICK')) || 10,
		weightHardFail:
			Number(config.get<number>('ENGAGEMENT_WEIGHT_HARD_FAIL')) || -30,
		weightSoftFail:
			Number(config.get<number>('ENGAGEMENT_WEIGHT_SOFT_FAIL')) || 0,
		unsubReset:
			(
				config.get<string>('ENGAGEMENT_UNSUB_RESET') || 'true'
			).toLowerCase() === 'true',
		weightUnsub:
			Number(config.get<number>('ENGAGEMENT_WEIGHT_UNSUB')) || -50,
		decay: {
			enabled:
				(
					config.get<string>('ENGAGEMENT_DECAY_ENABLED') || 'true'
				).toLowerCase() === 'true',
			cron: config.get<string>('ENGAGEMENT_DECAY_CRON') || '0 3 * * *',
			percent:
				Number(config.get<number>('ENGAGEMENT_DECAY_PERCENT')) || 5,
			minScore:
				Number(config.get<number>('ENGAGEMENT_DECAY_MIN_SCORE')) || 0,
			maxDelta:
				Number(config.get<number>('ENGAGEMENT_DECAY_MAX_DELTA')) || 50,
			activeOnly:
				(
					config.get<string>('ENGAGEMENT_DECAY_ACTIVE_ONLY') || 'true'
				).toLowerCase() === 'true',
			batchSize:
				Number(config.get<number>('ENGAGEMENT_DECAY_BATCH_SIZE')) ||
				5000
		}
	}
}
