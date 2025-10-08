import { FileResponseDto } from '@/api/storage/dtos'
import { getPublicUrl } from '@/core/storage/utils'
import { StorageFile } from '@/generated/client'

/**
 * Преобразует сущность StorageFile в публичный DTO.
 */
export function mapToFileResponse(
	file: StorageFile,
	s3Config: {
		region: string
		endpoint?: string
		publicEndpoint?: string
		bucketName: string
	}
): FileResponseDto {
	const url = getPublicUrl(s3Config.bucketName, file.storageKey, {
		endpoint: s3Config.endpoint,
		publicEndpoint: s3Config.publicEndpoint,
		region: s3Config.region
	})

	const thumbnailUrl = file.thumbnailKey
		? getPublicUrl(s3Config.bucketName, file.thumbnailKey, {
				endpoint: s3Config.endpoint,
				publicEndpoint: s3Config.publicEndpoint,
				region: s3Config.region
			})
		: null

	return {
		id: file.id,
		name: file.name,
		url: url,
		thumbnailUrl: thumbnailUrl || undefined,
		mimeType: file.mimeType,
		size: Number(file.size),
		isImage: file.mimeType.startsWith('image/'),
		metadata: file.metadata as Record<string, any>,
		folderId: file.folderId,
		isFavorite: file.isFavorite,
		useCount: 0,
		createdAt: file.createdAt,
		updatedAt: file.updatedAt
	}
}
