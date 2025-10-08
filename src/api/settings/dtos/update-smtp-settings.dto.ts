import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger'
import { IsOptional, IsString } from 'class-validator'

import { SmtpSettingsDto } from './smtp-settings.dto'

export class UpdateSmtpSettingsDto extends PartialType(
	OmitType(SmtpSettingsDto, ['smtpPassword'] as const)
) {
	@ApiProperty({
		description: 'SMTP пароль',
		example: 'password123',
		required: false
	})
	@IsString({ message: 'SMTP пароль должен быть строкой' })
	@IsOptional()
	smtpPassword?: string
}
