import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { EngagementDecayProcessor } from './engagement-decay.processor'
import { EngagementDecayScheduler } from './engagement-decay.scheduler'

@Module({
	imports: [
		PrismaModule,
		ConfigModule,
		BullModule.registerQueueAsync({
			name: 'engagement-decay',
			imports: [ConfigModule],
			useFactory: (config: ConfigService) => ({
				defaultJobOptions: {
					removeOnComplete:
						Number(
							config.get<number>('DECAY_REMOVE_ON_COMPLETE')
						) || 100,
					removeOnFail:
						(
							config.get<string>('DECAY_REMOVE_ON_FAIL') || 'true'
						).toLowerCase() === 'true'
				}
			}),
			inject: [ConfigService]
		})
	],
	providers: [EngagementDecayProcessor, EngagementDecayScheduler]
})
export class EngagementDecayModule {}
