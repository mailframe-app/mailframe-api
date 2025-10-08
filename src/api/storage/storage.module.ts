import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'
import { StorageModule as CoreStorageModule } from '@/core/storage/storage.module'
import { StorageProcessor } from '@/core/storage/storage.processor'
import { LoggingModule } from '@/libs/logging/logging.module'

import { STORAGE_CONTROLLERS } from './controllers'
import { FILE_USECASES, FOLDER_USECASES, TRASH_USECASES } from './usecase'

@Module({
	imports: [
		BullModule.registerQueue({
			name: 'storage-jobs'
		}),
		PrismaModule,
		CoreStorageModule,
		LoggingModule
	],
	controllers: [...STORAGE_CONTROLLERS],
	providers: [
		...FOLDER_USECASES,
		...FILE_USECASES,
		...TRASH_USECASES,
		StorageProcessor
	],
	exports: [...FOLDER_USECASES, ...FILE_USECASES, ...TRASH_USECASES]
})
export class StorageModule {}
