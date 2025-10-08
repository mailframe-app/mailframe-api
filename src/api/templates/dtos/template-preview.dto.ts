import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsObject, IsOptional } from 'class-validator'

class TemplateTagDto {
	@ApiProperty({ description: 'ID тега' })
	id: string

	@ApiProperty({ description: 'Название тега' })
	name: string

	@ApiProperty({ description: 'Slug тега' })
	slug: string
}

export class TemplatePreviewDto {
	@ApiProperty({ description: 'Уникальный идентификатор шаблона' })
	id: string

	@ApiProperty({ description: 'Название шаблона' })
	name: string

	@ApiPropertyOptional({
		description: 'URL превью изображения шаблона',
		type: 'string',
		nullable: true
	})
	previewUrl: string | null

	@ApiProperty({ description: 'Является ли шаблон системным' })
	isSystem: boolean

	@ApiProperty({
		description: 'Добавлен ли шаблон в избранное текущим пользователем'
	})
	isFavorite: boolean

	@ApiProperty({
		description: 'Массив привязанных тегов',
		type: [TemplateTagDto]
	})
	tags: TemplateTagDto[]

	@ApiProperty({ description: 'Дата создания' })
	createdAt: Date

	@ApiProperty({ description: 'Дата обновления' })
	updatedAt: Date

	@ApiPropertyOptional({
		description: 'Сопоставление переменных для шаблона',
		type: 'object',
		additionalProperties: true
	})
	@IsOptional()
	@IsObject()
	variableMapping: Record<string, any>
}
