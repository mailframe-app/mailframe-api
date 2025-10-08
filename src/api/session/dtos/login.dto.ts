import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger'
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator'

import { Session } from '@/core/interfaces'

export class LoginRequest {
	@ApiProperty({
		description: 'Email пользователя',
		example: 'e.oroch@gmail.com'
	})
	@IsString({ message: 'Электронная почта должна быть строкой' })
	@IsEmail({}, { message: 'Некорректный формат электронной почты' })
	@IsNotEmpty({ message: 'Электронная почта обязательна для заполнения' })
	public email: string

	@ApiProperty({
		description: 'Пароль пользователя',
		example: '654321',
		maxLength: 128
	})
	@IsString({ message: 'Пароль должен быть строкой' })
	@IsNotEmpty({ message: 'Поле пароль не может быть пустым' })
	@MaxLength(128, {
		message: 'Пароль должен содержать не более 128 символов'
	})
	public password: string
}

export class LoginSessionResponse implements Session {
	@ApiProperty({
		description: 'Уникальный идентификатор сессии',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	public id: string

	@ApiProperty({
		description: 'Токен сессии',
		example:
			'261527f4958ee90eb3ff34ba59154f468c241b0f026340d38c882d70b1b18eb3d7128c9e7d085e76'
	})
	public token: string

	@ApiProperty({
		description: 'Уникальный идентификатор пользователя',
		example: '08a96e4b-7b23-4e65-a23f-49a6f2e5d8f1'
	})
	public userId: string
}

export class LoginMfaResponse {
	@ApiProperty({
		description: 'Ticket для дальнейшей проверки MFA',
		example: 'bff74763b7697eb38664d28a41937a2887648a2f'
	})
	public ticket: string

	@ApiProperty({
		description: 'Разрешенные методы MFA',
		example: ['Totp', 'Recovery']
	})
	public allowedMethods: string[]

	@ApiProperty({
		description: 'Уникальный идентификатор пользователя',
		example: '84ac0c40-dc6e-4df0-b7bf-9df220fd994a'
	})
	public userId: string
}

@ApiExtraModels(LoginSessionResponse, LoginMfaResponse)
export class LoginResponse {
	@ApiProperty({
		description: 'Ответ на авторизацию',
		oneOf: [
			{ $ref: getSchemaPath(LoginSessionResponse) },
			{ $ref: getSchemaPath(LoginMfaResponse) }
		],
		type: () => Object
	})
	name: LoginSessionResponse | LoginMfaResponse
}
