import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateTagDto {
	@ApiProperty({
		example: 'Хеадер',
		description: 'Название тега'
	})
	@IsString()
	@IsNotEmpty()
	@Length(1, 50)
	name: string

	@ApiProperty({
		example: 'template',
		description: 'Тип тега',
		enum: ['template', 'block']
	})
	@IsString()
	@IsNotEmpty()
	type: 'template' | 'block'
}
