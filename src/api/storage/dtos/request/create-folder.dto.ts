import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator'

export class CreateFolderDto {
	@ApiProperty({
		description: 'Имя папки',
		example: 'Моя новая папка'
	})
	@IsString()
	@IsNotEmpty()
	name: string

	@ApiProperty({
		description: 'ID родительской папки (опционально)',
		example: 'uuid-goes-here',
		required: false
	})
	@IsOptional()
	@IsUUID()
	parentId?: string
}
