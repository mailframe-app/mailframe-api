import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

export class UploadFileDto {
	@ApiProperty({
		description: 'ID папки для загрузки файла (null для загрузки в корень)',
		required: false
	})
	@IsOptional()
	@IsUUID()
	folderId?: string

	@ApiProperty({
		description: 'Файл для загрузки',
		required: true,
		type: 'string',
		format: 'binary'
	})
	file: any
}
