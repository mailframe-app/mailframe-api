import { ApiProperty } from '@nestjs/swagger'

export class UpdateAvatarDto {
	@ApiProperty({
		type: 'string',
		format: 'binary',
		description: 'Файл аватара (PNG, JPG, WEBP, до 5МБ)'
	})
	file: any
}
