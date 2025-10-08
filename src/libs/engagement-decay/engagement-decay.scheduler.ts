import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Queue } from 'bullmq'

@Injectable()
export class EngagementDecayScheduler implements OnModuleInit {
	constructor(
		@InjectQueue('engagement-decay') private readonly queue: Queue,
		private readonly config: ConfigService
	) {}

	public async onModuleInit() {
		const enabled =
			(
				this.config.get<string>('ENGAGEMENT_DECAY_ENABLED') || 'true'
			).toLowerCase() === 'true'
		if (!enabled) return
		const cron =
			this.config.get<string>('ENGAGEMENT_DECAY_CRON') || '0 3 * * *' // каждый день в 03:00
		await this.queue.add(
			'engagement-decay-job',
			{ dryRun: false },
			{
				repeat: {
					pattern: cron,
					tz: this.config.get<string>('TZ') || 'UTC'
				}
			}
		)
	}
}
