import { ApiProperty } from '@nestjs/swagger'

import { FileResponseDto } from './file-response.dto'
import { FolderResponseDto } from './folder-response.dto'

export class BreadcrumbDto {
	@ApiProperty()
	id: string | null

	@ApiProperty()
	name: string
}

class StorageMetaDto {
	@ApiProperty()
	totalFiles: number

	@ApiProperty({ type: [BreadcrumbDto] })
	path: BreadcrumbDto[]

	@ApiProperty()
	parentId: string | null

	@ApiProperty()
	page: number

	@ApiProperty()
	limit: number

	@ApiProperty()
	totalPages: number
}
export class StorageItemResponseDto {
	@ApiProperty({
		description: 'Массив папок',
		type: [FolderResponseDto]
	})
	folders: FolderResponseDto[]

	@ApiProperty({
		description: 'Массив файлов',
		type: [FileResponseDto]
	})
	files: FileResponseDto[]

	@ApiProperty({
		description: 'Мета-информация',
		type: StorageMetaDto
	})
	meta: StorageMetaDto
}
