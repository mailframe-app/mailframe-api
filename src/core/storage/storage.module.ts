import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { LoggingModule } from '@/libs/logging/logging.module'

import s3Config from './config/s3.config'
import { OrphanedFilesCleanupService } from './orphaned-files-cleanup.service'
import { StorageService } from './storage.service'

@Module({
	imports: [ConfigModule.forFeature(s3Config), LoggingModule],
	providers: [
		{
			provide: 'IStorageService',
			useClass: StorageService
		},
		StorageService,
		OrphanedFilesCleanupService
	],
	exports: ['IStorageService', ConfigModule, StorageService],
	controllers: []
})
export class StorageModule {}
