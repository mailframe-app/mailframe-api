import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

import { SmtpSettingsDto } from './smtp-settings.dto'

export class TestSmtpRequestDto {
	@ApiProperty({
		description: 'Идентификатор настроек SMTP для тестирования',
		example: '550e8400-e29b-41d4-a716-446655440000',
		required: false
	})
	@IsUUID('4', { message: 'Некорректный формат UUID' })
	@IsOptional()
	settingsId?: string

	@ApiProperty({
		description: 'Настройки SMTP для тестирования без сохранения',
		required: false,
		type: SmtpSettingsDto
	})
	@IsOptional()
	testSettings?: SmtpSettingsDto
}

export class TestSmtpResponseDto {
	@ApiProperty({
		description: 'Результат тестирования',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате',
		example: 'Соединение с SMTP сервером успешно установлено'
	})
	message: string

	@ApiProperty({
		description: 'Сообщение об ошибке (если есть)',
		example: 'Connection refused',
		required: false
	})
	@IsOptional()
	error?: string

	@ApiProperty({
		description: 'Дополнительные детали',
		required: false
	})
	@IsOptional()
	details?: any
}
