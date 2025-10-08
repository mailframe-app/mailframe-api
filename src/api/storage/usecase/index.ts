import {
	DeleteFileUsecase,
	GetFilesUsecase,
	GetStorageStatsUsecase,
	MoveFileUsecase,
	RenameFileUsecase,
	ToggleFavoriteUsecase,
	UploadFileUsecase
} from './file'
import {
	CreateFolderUsecase,
	DeleteFolderUsecase,
	GetFolderTreeUsecase,
	MoveFolderUsecase,
	RenameFolderUsecase
} from './folder'
import {
	EmptyTrashUsecase,
	GetTrashedFilesUsecase,
	PermanentDeleteFileUsecase,
	RestoreFileUsecase
} from './trash'

export const FOLDER_USECASES = [
	CreateFolderUsecase,
	DeleteFolderUsecase,
	GetFolderTreeUsecase,
	MoveFolderUsecase,
	RenameFolderUsecase
]

export const FILE_USECASES = [
	DeleteFileUsecase,
	GetFilesUsecase,
	MoveFileUsecase,
	RenameFileUsecase,
	ToggleFavoriteUsecase,
	UploadFileUsecase,
	GetStorageStatsUsecase
]

export const TRASH_USECASES = [
	EmptyTrashUsecase,
	GetTrashedFilesUsecase,
	PermanentDeleteFileUsecase,
	RestoreFileUsecase
]
