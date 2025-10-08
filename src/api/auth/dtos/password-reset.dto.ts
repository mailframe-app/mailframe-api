import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsNotEmpty, IsString } from 'class-validator'

import { IsPassword } from '@/core/decorators'

export class SendPasswordResetRequest {
	@ApiProperty({
		description: 'Email связанный с аккаунтом',
		example: 'john.doe@example.com'
	})
	@IsString({ message: 'Электронная почта должна быть строкой' })
	@IsEmail({}, { message: 'Некорректный формат электронной почты' })
	@IsNotEmpty({ message: 'Электронная почта обязательна для заполнения' })
	public email: string
}

export class SendPasswordResetResponse {
	@ApiProperty({
		description: 'Успешно ли отправлено письмо',
		example: true
	})
	public success: boolean

	@ApiProperty({
		description: 'Сообщение',
		example: 'Письмо для сброса пароля отправлено. Проверьте вашу почту.'
	})
	public message: string
}

export class PasswordResetRequest {
	@ApiProperty({
		description: 'Новый пароль',
		example: '12345678',
		minLength: 8,
		maxLength: 128
	})
	@IsString({ message: 'Пароль должен быть строкой' })
	@IsNotEmpty({ message: 'Пароль обязателен для заполнения' })
	@IsPassword({
		message:
			'Пароль не может содержать пробелы и должен быть от 8 до 128 символов'
	})
	password: string
}

export class PasswordResetResponse {
	@ApiProperty({
		description: 'Успешно ли изменен пароль',
		example: true
	})
	public success: boolean

	@ApiProperty({
		description: 'Сообщение',
		example: 'Пароль успешно изменен'
	})
	public message: string
}
