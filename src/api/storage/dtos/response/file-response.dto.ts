import { ApiProperty } from '@nestjs/swagger'

export class FileResponseDto {
	@ApiProperty({
		description: 'Уникальный идентификатор файла',
		example: 'uuid-goes-here'
	})
	id: string

	@ApiProperty({
		description: 'Имя файла',
		example: 'document.pdf'
	})
	name: string

	@ApiProperty({
		description: 'Публичный URL файла',
		example: 'https://storage.example.com/path/to/document.pdf'
	})
	url: string

	@ApiProperty({
		description: 'URL превью (только для изображений)',
		example: 'https://storage.example.com/path/to/thumbnail.jpg',
		required: false
	})
	thumbnailUrl?: string

	@ApiProperty({
		description: 'MIME-тип файла',
		example: 'application/pdf'
	})
	mimeType: string

	@ApiProperty({
		description: 'Размер файла в байтах',
		example: 1024000
	})
	size: number

	@ApiProperty({
		description: 'Является ли файл изображением',
		example: false
	})
	isImage: boolean

	@ApiProperty({
		description: 'Метаданные файла',
		example: { width: 1920, height: 1080 },
		required: false
	})
	metadata?: Record<string, any>

	@ApiProperty({
		description: 'ID папки, в которой находится файл',
		example: 'uuid-goes-here',
		required: false
	})
	folderId?: string

	@ApiProperty({
		description: 'Отмечен ли файл как избранный',
		example: false
	})
	isFavorite: boolean

	@ApiProperty({
		description: 'Количество использований файла',
		example: 0
	})
	useCount: number

	@ApiProperty({
		description: 'Дата создания',
		example: '2023-07-21T12:00:00Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата обновления',
		example: '2023-07-21T12:00:00Z'
	})
	updatedAt: Date
}
