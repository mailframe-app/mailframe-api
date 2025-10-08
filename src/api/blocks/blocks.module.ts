import { Module } from '@nestjs/common'

import { StorageModule } from '@/core/storage/storage.module'
import { ScreenshotModule } from '@/libs/screenshot/screenshot.module'

import { BLOCKS_CONTROLLERS } from './controllers'
import { BLOCKS_USECASES } from './usecase'

@Module({
	imports: [StorageModule, ScreenshotModule],
	controllers: BLOCKS_CONTROLLERS,
	providers: BLOCKS_USECASES
})
export class BlocksModule {}
