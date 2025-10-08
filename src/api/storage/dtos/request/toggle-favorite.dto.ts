import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean } from 'class-validator'

export class ToggleFavoriteDto {
	@ApiProperty({
		description: 'Добавить в избранное или убрать',
		example: true
	})
	@IsBoolean()
	isFavorite: boolean
}
