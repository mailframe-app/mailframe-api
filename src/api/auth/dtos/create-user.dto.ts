import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator'

import { IsPassword, IsUserName } from '@/core/decorators'

import { LoginSessionResponse } from '../../session/dtos'

export class CreateUserRequest {
	@ApiProperty({
		description: 'Имя пользователя',
		example: 'John Doe'
	})
	@IsString({ message: 'Имя должно быть строкой' })
	@IsNotEmpty({ message: 'Имя обязательно для заполнения' })
	@MaxLength(50, { message: 'Имя не должно превышать 50 символов' })
	@IsUserName()
	public name: string

	@ApiProperty({
		description: 'Email пользователя',
		example: 'john@gmail.com'
	})
	@IsString({ message: 'Электронная почта должна быть строкой' })
	@IsEmail({}, { message: 'Некорректный формат электронной почты' })
	@MaxLength(50, {
		message: 'Электронная почта не должна превышать 50 символов'
	})
	@IsNotEmpty({ message: 'Электронная почта обязательна для заполнения' })
	public email: string

	@ApiProperty({
		description: 'Пароль пользователя',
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
	public password: string
}

export class CreateUserResponse extends LoginSessionResponse {}
