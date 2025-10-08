import { FolderResponseDto } from '@/api/storage/dtos'
import { StorageFolder } from '@/generated/client'

/**
 * Преобразует сущность StorageFolder в публичный DTO.
 */
export function mapToFolderResponse(
	folder: StorageFolder,
	filesCount: number
): FolderResponseDto {
	return {
		id: folder.id,
		name: folder.name,
		parentId: folder.parentId,
		createdAt: folder.createdAt,
		updatedAt: folder.updatedAt,
		filesCount: filesCount
	}
}
