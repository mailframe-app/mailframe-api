import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'

import { StorageModule } from '@/core/storage/storage.module'
import { MailModule } from '@/libs/mail/mail.module'
import { ScreenshotModule } from '@/libs/screenshot/screenshot.module'

import { TEMPLATES_CONTROLLERS } from './controllers'
import { TemplatePreviewProcessor } from './services'
import { TEMPLATES_USECASES } from './usecase'

@Module({
	imports: [
		BullModule.registerQueue({
			name: 'template-preview'
		}),
		BullModule.registerQueue({
			name: 'mail'
		}),
		StorageModule,
		ScreenshotModule,
		MailModule
	],
	controllers: TEMPLATES_CONTROLLERS,
	providers: [...TEMPLATES_USECASES, TemplatePreviewProcessor]
})
export class TemplatesModule {}
