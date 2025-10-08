import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'

import { StorageModule } from '@/core/storage/storage.module'
import { FileParsingModule } from '@/libs/file-parsing/file-parsing.module'
import { LoggingModule } from '@/libs/logging/logging.module'

import { ContactsBulkModule } from '../contacts-bulk/contacts-bulk.module'

import { CONTACTS_IMPORT_CONTROLLERS } from './controllers'
import { ImportProcessor } from './import.processor'
import {
	CancelImportUsecase,
	GetImportHistoryUsecase,
	GetImportStatusUsecase,
	StartImportUsecase,
	UploadFileUsecase
} from './usecase'

@Module({
	imports: [
		BullModule.registerQueue({ name: 'import-jobs' }),
		LoggingModule,
		StorageModule,
		ContactsBulkModule,
		FileParsingModule
	],
	controllers: CONTACTS_IMPORT_CONTROLLERS,
	providers: [
		StartImportUsecase,
		ImportProcessor,
		UploadFileUsecase,
		GetImportStatusUsecase,
		GetImportHistoryUsecase,
		CancelImportUsecase
	]
})
export class ContactsImportModule {}
