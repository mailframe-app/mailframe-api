import { ApiPropertyOptional } from '@nestjs/swagger'
import {
	IsArray,
	IsObject,
	IsOptional,
	IsString,
	IsUUID
} from 'class-validator'

export class CreateTemplateDto {
	@ApiPropertyOptional({
		example: 'Новостная рассылка',
		description: 'Название шаблона (если не указано, будет "Новый шаблон")',
		default: 'Новый шаблон'
	})
	@IsOptional()
	@IsString()
	name?: string

	@ApiPropertyOptional({
		example: { ROOT: { type: 'div', props: {}, nodes: [] } },
		description: 'Состояние редактора в формате CraftJS'
	})
	@IsOptional()
	@IsObject()
	editorState?: object

	@ApiPropertyOptional({
		example: '<div><h1>Привет, {{username}}!</h1></div>',
		description: 'HTML-представление шаблона для генерации превью'
	})
	@IsOptional()
	@IsString()
	bodyHtml?: string

	@ApiPropertyOptional({
		example: {
			'{{username}}': { fieldKey: 'name', default: 'Уважаемый клиент' },
			'{{email}}': { fieldKey: 'email', default: '' }
		},
		description: 'Маппинг переменных шаблона на поля контактов'
	})
	@IsOptional()
	@IsObject()
	variableMapping?: object

	@ApiPropertyOptional({
		description: 'Массив ID тегов для связи с шаблоном',
		type: [String],
		example: ['f47ac10b-58cc-4372-a567-0e02b2c3d479']
	})
	@IsOptional()
	@IsArray()
	@IsUUID('4', { each: true })
	tagIds?: string[]
}
