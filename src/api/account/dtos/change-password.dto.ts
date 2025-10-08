import { ApiProperty } from '@nestjs/swagger'
import { IsString } from 'class-validator'

import { IsPassword } from '@/core/decorators'

export class ChangePasswordRequest {
	@ApiProperty({
		description: 'Текущий пароль',
		example: '123456'
	})
	@IsString({ message: 'Текущий пароль должен быть строкой' })
	@IsPassword({
		message:
			'Текущий пароль не может содержать пробелы и должен быть от 8 до 128 символов'
	})
	public currentPassword: string

	@ApiProperty({
		description: 'Новый пароль',
		example: '654321'
	})
	@IsString({ message: 'Новый пароль должен быть строкой' })
	@IsPassword({
		message:
			'Новый пароль не может содержать пробелы и должен быть от 8 до 128 символов'
	})
	public newPassword: string
}

export class ChangePasswordResponse {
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
