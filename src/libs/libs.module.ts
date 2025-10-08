import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'

import { getBullmqConfig } from '@/config/bullmq.config'

import { EncryptionModule } from './encryption/encryption.module'
import { EngagementDecayModule } from './engagement-decay/engagement-decay.module'
import { FileParsingModule } from './file-parsing/file-parsing.module'
import { LoggingModule } from './logging/logging.module'
import { MailModule } from './mail/mail.module'
import { ScreenshotModule } from './screenshot/screenshot.module'

@Module({
	imports: [
		BullModule.forRootAsync({
			imports: [ConfigModule],
			useFactory: getBullmqConfig,
			inject: [ConfigService]
		}),
		LoggingModule,
		MailModule,
		EncryptionModule,
		FileParsingModule,
		ScreenshotModule,
		EngagementDecayModule
	],
	exports: [
		LoggingModule,
		MailModule,
		EncryptionModule,
		FileParsingModule,
		ScreenshotModule,
		EngagementDecayModule
	]
})
export class LibsModule {}
