import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateFolderDto {
	@ApiProperty({
		description: 'Новое имя папки',
		example: 'Новое имя папки'
	})
	@IsString()
	@IsNotEmpty()
	name: string
}
