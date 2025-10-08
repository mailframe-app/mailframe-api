import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

class TemplateTagDto {
	@ApiProperty({ description: 'ID тега' })
	id: string

	@ApiProperty({ description: 'Название тега' })
	name: string

	@ApiProperty({ description: 'Slug тега' })
	slug: string
}

export class TemplateDetailDto {
	@ApiProperty({ description: 'Уникальный идентификатор шаблона' })
	id: string

	@ApiProperty({ description: 'Название шаблона' })
	name: string

	@ApiPropertyOptional({
		description: 'Состояние редактора CraftJS в формате JSON',
		nullable: true,
		example: {
			ROOT: { type: { resolvedName: 'Container' }, props: {}, nodes: [] }
		}
	})
	editorState: object | null

	@ApiPropertyOptional({
		description: 'HTML код шаблона',
		type: 'string',
		nullable: true,
		example: '<div>Привет, {{username}}!</div>'
	})
	bodyHtml: string | null

	@ApiPropertyOptional({
		description: 'Маппинг переменных для персонализации',
		nullable: true,
		example: {
			'{{username}}': { fieldKey: 'firstName', default: 'Пользователь' },
			'{{email}}': { fieldKey: 'email', default: 'user@example.com' }
		}
	})
	variableMapping: object | null

	@ApiProperty({ description: 'Является ли шаблон системным' })
	isSystem: boolean

	@ApiPropertyOptional({
		description: 'URL превью изображения шаблона',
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

	@ApiProperty({ description: 'Дата создания' })
	createdAt: Date

	@ApiProperty({ description: 'Дата обновления' })
	updatedAt: Date
}
