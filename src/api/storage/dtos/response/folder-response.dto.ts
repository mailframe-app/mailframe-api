import { ApiProperty } from '@nestjs/swagger'

export class FolderResponseDto {
	@ApiProperty({
		description: 'Уникальный идентификатор папки',
		example: 'uuid-goes-here'
	})
	id: string

	@ApiProperty({
		description: 'Имя папки',
		example: 'Моя папка'
	})
	name: string

	@ApiProperty({
		description: 'ID родительской папки (null для корневой)',
		example: 'uuid-goes-here',
		required: false
	})
	parentId?: string

	@ApiProperty({
		description: 'Дата создания',
		example: '2023-07-21T12:00:00Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Количество файлов в папке',
		example: 10
	})
	filesCount: number

	@ApiProperty({
		description: 'Дата обновления',
		example: '2023-07-21T12:00:00Z'
	})
	updatedAt: Date
}
