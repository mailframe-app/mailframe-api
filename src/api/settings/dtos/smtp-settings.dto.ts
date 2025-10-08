import { ApiProperty } from '@nestjs/swagger'
import {
	IsBoolean,
	IsEmail,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Max,
	Min
} from 'class-validator'

export class SmtpSettingsDto {
	@ApiProperty({
		description: 'SMTP хост',
		example: 'smtp.gmail.com',
		required: true
	})
	@IsString({ message: 'SMTP хост должен быть строкой' })
	@IsNotEmpty({ message: 'SMTP хост не может быть пустым' })
	smtpHost: string

	@ApiProperty({
		description: 'SMTP порт',
		example: 587,
		required: true,
		minimum: 1,
		maximum: 65535
	})
	@IsInt({ message: 'SMTP порт должен быть целым числом' })
	@Min(1, { message: 'SMTP порт должен быть больше 0' })
	@Max(65535, { message: 'SMTP порт должен быть меньше 65536' })
	smtpPort: number

	@ApiProperty({
		description: 'Использовать SSL/TLS',
		example: true,
		required: true
	})
	@IsBoolean({ message: 'SSL/TLS флаг должен быть булевым значением' })
	smtpSecure: boolean

	@ApiProperty({
		description: 'SMTP пользователь',
		example: 'user@gmail.com',
		required: true
	})
	@IsString({ message: 'SMTP пользователь должен быть строкой' })
	smtpUser: string

	@ApiProperty({
		description: 'SMTP пароль',
		example: 'password123',
		required: true
	})
	@IsString({ message: 'SMTP пароль должен быть строкой' })
	smtpPassword: string

	@ApiProperty({
		description: 'Email отправителя',
		example: 'noreply@example.com',
		required: true
	})
	@IsEmail({}, { message: 'Некорректный формат email отправителя' })
	@IsNotEmpty({ message: 'Email отправителя не может быть пустым' })
	smtpFromEmail: string

	@ApiProperty({
		description: 'Имя отправителя',
		example: 'Example Company',
		required: false
	})
	@IsString({ message: 'Имя отправителя должно быть строкой' })
	@IsOptional()
	smtpFromName?: string

	@ApiProperty({
		description: 'Использовать по умолчанию',
		example: true,
		required: false,
		default: true
	})
	@IsBoolean({ message: 'Флаг "по умолчанию" должен быть булевым значением' })
	@IsOptional()
	isDefault?: boolean
}

export class SmtpSettingsResponse extends SmtpSettingsDto {
	@ApiProperty({
		description: 'Уникальный идентификатор настроек SMTP',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	id: string

	@ApiProperty({
		description: 'Идентификатор владельца настроек',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	userId: string

	@ApiProperty({
		description: 'Дата создания',
		example: '2024-05-24T14:21:56.094Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата последнего обновления',
		example: '2024-05-24T14:21:56.094Z'
	})
	updatedAt: Date
}
