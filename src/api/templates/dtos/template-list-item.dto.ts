import { ApiProperty } from '@nestjs/swagger'

class TemplateTagDto {
	@ApiProperty({ description: 'ID тега' })
	id: string

	@ApiProperty({ description: 'Название тега' })
	name: string

	@ApiProperty({ description: 'Slug тега' })
	slug: string
}

export class TemplateListItemDto {
	@ApiProperty({ description: 'Уникальный идентификатор шаблона' })
	id: string

	@ApiProperty({ description: 'Название шаблона' })
	name: string

	@ApiProperty({ description: 'Является ли шаблон системным' })
	isSystem: boolean

	@ApiProperty({
		description: 'URL превью изображения',
		type: 'string',
		nullable: true
	})
	previewUrl: string | null

	@ApiProperty({
		description: 'Массив привязанных тегов',
		type: [TemplateTagDto]
	})
	tags: TemplateTagDto[]

	@ApiProperty({
		description: 'Добавлен ли шаблон в избранное текущим пользователем'
	})
	isFavorite: boolean

	@ApiProperty({
		description: 'Дата создания шаблона'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата последнего обновления шаблона'
	})
	updatedAt: Date
}
