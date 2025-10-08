import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

export class RestoreFileDto {
	@ApiProperty({
		description:
			'ID папки для восстановления (null для восстановления в корень)',
		required: false
	})
	@IsOptional()
	@IsUUID()
	folderId?: string
}
