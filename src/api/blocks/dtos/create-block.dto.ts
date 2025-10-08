import { ApiProperty } from '@nestjs/swagger'
import {
	IsArray,
	IsNotEmpty,
	IsObject,
	IsString,
	IsUUID
} from 'class-validator'

export class CreateBlockDto {
	@ApiProperty({
		example: 'Awesome Block',
		description: 'Название переиспользуемого блока'
	})
	@IsString()
	@IsNotEmpty()
	name: string

	@ApiProperty({
		example: { time: 1635337549849, blocks: [] },
		description: 'Содержимое блока в формате JSON из редактора'
	})
	@IsObject()
	content: object

	@ApiProperty({
		example: '<div><h1>My Block</h1></div>',
		description: 'HTML-представление блока для генерации превью'
	})
	@IsString()
	@IsNotEmpty()
	html: string

	@ApiProperty({
		description: 'Массив ID тегов для связи с блоком',
		type: [String],
		example: ['f47ac10b-58cc-4372-a567-0e02b2c3d479']
	})
	@IsArray()
	@IsUUID('4', { each: true })
	tags: string[]
}
