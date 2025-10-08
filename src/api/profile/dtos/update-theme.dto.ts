import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateThemeDto {
	@ApiProperty({
		description: 'Название темы из CONSTA',
		example: 'presetGpnDefault'
	})
	@IsNotEmpty()
	@IsString()
	theme: string
}
