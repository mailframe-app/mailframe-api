import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateFileDto {
	@ApiProperty({
		description: 'Новое имя файла',
		example: 'новое-имя-файла.jpg'
	})
	@IsString()
	@IsNotEmpty()
	name: string
}
