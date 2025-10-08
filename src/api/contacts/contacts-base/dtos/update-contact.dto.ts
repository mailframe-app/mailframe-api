import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsArray,
	IsEmail,
	IsEnum,
	IsOptional,
	IsString,
	IsUUID,
	MaxLength,
	ValidateNested
} from 'class-validator'

import { ContactStatus } from '@/generated/client'

import { ContactResponseDto } from './contact-response.dto'

export class UpdateContactFieldDto {
	@ApiProperty({
		description: 'Ключ поля для обновления',
		example: 'fullName'
	})
	@IsString()
	fieldKey: string

	@ApiProperty({
		description: 'Новое значение поля',
		example: 'Иван Петров'
	})
	@IsString()
	@MaxLength(1000)
	value: string
}

export class UpdateContactDto {
	@ApiPropertyOptional({
		description: 'Новый email адрес контакта',
		example: 'new.email@example.com'
	})
	@IsOptional()
	@IsEmail({}, { message: 'Некорректный формат email адреса' })
	email?: string

	@ApiPropertyOptional({
		description: 'Новый статус контакта',
		enum: ContactStatus
	})
	@IsOptional()
	@IsEnum(ContactStatus)
	status?: ContactStatus

	@ApiPropertyOptional({
		description: 'Поля для обновления',
		type: [UpdateContactFieldDto]
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => UpdateContactFieldDto)
	fields?: UpdateContactFieldDto[]

	@ApiPropertyOptional({
		description:
			'Массив ID групп, который полностью заменит текущий список групп у контакта',
		type: [String],
		example: ['group-uuid-3']
	})
	@IsOptional()
	@IsArray()
	@IsUUID('4', {
		each: true,
		message: 'Каждый ID группы должен быть валидным UUID'
	})
	groupIds?: string[]
}

export class UpdateContactResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Контакт успешно обновлен' })
	message: string

	@ApiProperty({ type: ContactResponseDto })
	contact: ContactResponseDto
}
