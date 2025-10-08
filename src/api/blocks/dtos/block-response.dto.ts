import { ApiProperty } from '@nestjs/swagger'

class BlockTagDto {
	@ApiProperty({ description: 'ID тега' })
	id: string

	@ApiProperty({ description: 'Название тега' })
	name: string

	@ApiProperty({ description: 'Slug тега' })
	slug: string
}

export class BlockResponseDto {
	@ApiProperty({ description: 'Уникальный идентификатор блока' })
	id: string

	@ApiProperty({ description: 'Название блока' })
	name: string

	@ApiProperty({
		description: 'Содержимое блока в формате JSON',
		example: { time: 1635337549849, blocks: [] }
	})
	content: object

	@ApiProperty({ description: 'Является ли блок системным' })
	isSystem: boolean

	@ApiProperty({
		description: 'URL превью изображения',
		type: 'string',
		nullable: true
	})
	previewUrl: string | null

	@ApiProperty({
		description: 'Массив привязанных тегов',
		type: [BlockTagDto]
	})
	tags: BlockTagDto[]

	@ApiProperty({
		description: 'Добавлен ли блок в избранное текущим пользователем'
	})
	isFavorite: boolean

	@ApiProperty({ description: 'Дата создания' })
	createdAt: Date

	@ApiProperty({ description: 'Дата обновления' })
	updatedAt: Date
}
