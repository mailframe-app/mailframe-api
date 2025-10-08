import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

export class MoveFolderDto {
	@ApiProperty({
		description:
			'ID новой родительской папки (null для перемещения в корень)',
		required: false,
		example: 'uuid-goes-here'
	})
	@IsOptional()
	@IsUUID()
	newParentId?: string
}
