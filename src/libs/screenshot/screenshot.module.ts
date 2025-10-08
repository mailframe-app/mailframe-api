import { Module } from '@nestjs/common'

import { LoggingModule } from '../logging/logging.module'

import { ScreenshotService } from './screenshot.service'

@Module({
	imports: [LoggingModule],
	providers: [ScreenshotService],
	exports: [ScreenshotService]
})
export class ScreenshotModule {}
