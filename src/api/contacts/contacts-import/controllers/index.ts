import { CancelImportController } from './cancel-import.controller'
import { GetImportHistoryController } from './get-import-history.controller'
import { GetImportStatusController } from './get-import-status.controller'
import { StartImportController } from './start-import.controller'
import { UploadController } from './upload.controller'

export const CONTACTS_IMPORT_CONTROLLERS = [
	UploadController,
	StartImportController,
	GetImportStatusController,
	GetImportHistoryController,
	CancelImportController
]
