import { ApiPropertyOptional } from '@nestjs/swagger'
import {
	IsArray,
	IsObject,
	IsOptional,
	IsString,
	IsUUID
} from 'class-validator'

export class UpdateTemplateDto {
	@ApiPropertyOptional({
		example: 'Обновленное название шаблона',
		description: 'Новое название шаблона'
	})
	@IsOptional()
	@IsString()
	name?: string

	@ApiPropertyOptional({
		example: { ROOT: { type: 'div', props: {}, nodes: [] } },
		description: 'Обновленное состояние редактора в формате CraftJS'
	})
	@IsOptional()
	@IsObject()
	editorState?: object

	@ApiPropertyOptional({
		example:
			'<div><h1>Привет, {{username}}!</h1><p>Обновленный контент</p></div>',
		description: 'Обновленное HTML-представление шаблона'
	})
	@IsOptional()
	@IsString()
	bodyHtml?: string

	@ApiPropertyOptional({
		example: {
			'{{username}}': { fieldKey: 'name', default: 'Уважаемый клиент' },
			'{{email}}': { fieldKey: 'email', default: '' }
		},
		description: 'Обновленный маппинг переменных шаблона'
	})
	@IsOptional()
	@IsObject()
	variableMapping?: object

	@ApiPropertyOptional({
		description:
			'Массив ID тегов для установки шаблону (полностью заменяет старый список)',
		type: [String],
		example: ['f47ac10b-58cc-4372-a567-0e02b2c3d479']
	})
	@IsOptional()
	@IsArray()
	@IsUUID('4', { each: true })
	tagIds?: string[]
}
