import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsString, Matches } from 'class-validator'

export class UpdateGroupDto {
	@ApiProperty({
		description: 'Название группы контактов',
		example: 'Клиенты',
		required: false
	})
	@IsString()
	@IsOptional()
	name?: string

	@ApiProperty({
		description: 'Описание группы контактов',
		example: 'Активные клиенты компании',
		required: false
	})
	@IsString()
	@IsOptional()
	description?: string

	@ApiProperty({
		description: 'Цвет группы в формате HEX',
		example: '#4A90E2',
		required: false
	})
	@IsString()
	@IsOptional()
	@Matches(/^#[0-9A-Fa-f]{6}$/, {
		message: 'Цвет должен быть в формате HEX (#RRGGBB)'
	})
	color?: string
}
