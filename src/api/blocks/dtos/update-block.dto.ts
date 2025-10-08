import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsOptional, IsString, IsUUID } from 'class-validator'

export class UpdateBlockDto {
	@ApiProperty({
		example: 'Even More Awesome Block',
		description: 'Новое название переиспользуемого блока',
		required: false
	})
	@IsOptional()
	@IsString()
	name?: string

	@ApiProperty({
		description:
			'Массив ID тегов для установки блоку (полностью заменяет старый список)',
		type: [String],
		example: ['f47ac10b-58cc-4372-a567-0e02b2c3d479'],
		required: false
	})
	@IsOptional()
	@IsArray()
	@IsUUID('4', { each: true })
	tags?: string[]
}
