import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean, IsNotEmpty } from 'class-validator'

export class UpdateOnboardingDto {
	@ApiProperty({
		description: 'Указывает, завершен ли онбординг',
		example: true
	})
	@IsNotEmpty()
	@IsBoolean()
	isCompleted: boolean
}
