import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

export class MoveFileDto {
	@ApiProperty({
		description: 'ID папки для перемещения (null для перемещения в корень)',
		required: false
	})
	@IsOptional()
	@IsUUID()
	folderId?: string
}
