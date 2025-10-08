import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
	IsArray,
	IsEmail,
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
	IsUUID,
	Length,
	ValidateNested
} from 'class-validator'

import { ContactStatus } from '@/generated/client'

export class ContactFieldValueDto {
	@ApiProperty({
		description: 'Ключ поля контакта',
		example: 'fullName'
	})
	@IsString()
	@Length(1, 50)
	fieldKey: string

	@ApiProperty({
		description: 'Значение поля',
		example: 'Иван Иванов'
	})
	@IsString()
	@Length(0, 500)
	value: string
}

export class CreateContactDto {
	@ApiProperty({
		description: 'Email адрес контакта',
		example: 'ivan.ivanov@example.com'
	})
	@IsEmail(
		{},
		{
			message: 'Некорректный email адрес'
		}
	)
	@IsNotEmpty({
		message: 'Email адрес обязателен'
	})
	@Transform(({ value }) =>
		typeof value === 'string' ? value.trim() : value
	)
	email: string

	@ApiPropertyOptional({
		description: 'Статус контакта',
		enum: ContactStatus,
		default: ContactStatus.ACTIVE
	})
	@IsOptional()
	@IsEnum(ContactStatus)
	status?: ContactStatus = ContactStatus.ACTIVE

	@ApiPropertyOptional({
		description: 'Дополнительные поля контакта',
		type: [ContactFieldValueDto]
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ContactFieldValueDto)
	fields?: ContactFieldValueDto[]

	@ApiPropertyOptional({
		description: 'Массив ID групп, в которые нужно добавить контакт',
		type: [String],
		example: ['group-uuid-1', 'group-uuid-2']
	})
	@IsOptional()
	@IsArray()
	@IsUUID('4', {
		each: true,
		message: 'Каждый ID группы должен быть валидным UUID'
	})
	groupIds?: string[]
}
