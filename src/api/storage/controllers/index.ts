import { FileController } from './file'
import { FolderController } from './folder'
import { StorageController } from './storage.controller'
import { TrashController } from './trash'

export { FileController, FolderController, StorageController, TrashController }

export const STORAGE_CONTROLLERS = [
	FileController,
	FolderController,
	TrashController,
	StorageController
]
