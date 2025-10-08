import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsArray,
	IsBoolean,
	IsEmail,
	IsObject,
	IsOptional,
	IsString,
	IsUUID,
	ValidateNested
} from 'class-validator'

export class ContactFieldDto {
	@ApiProperty({
		description: 'Ключ поля',
		example: 'firstName'
	})
	@IsString()
	fieldKey: string

	@ApiPropertyOptional({
		description: 'Имя поля (если не указано, используется ключ)',
		example: 'Имя'
	})
	@IsOptional()
	@IsString()
	fieldName?: string

	@ApiProperty({
		description: 'Значение поля',
		example: 'Иван'
	})
	@IsString()
	value: string
}

export class ContactDataDto {
	@ApiProperty({
		description: 'Email контакта',
		example: 'user@example.com'
	})
	@IsEmail()
	email: string

	@ApiPropertyOptional({
		description: 'Поля контакта',
		type: [ContactFieldDto]
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ContactFieldDto)
	fields?: ContactFieldDto[]
}

export class CreateNewGroupDto {
	@ApiProperty({
		description: 'Название новой группы',
		example: 'Импортированные контакты'
	})
	@IsString()
	name: string

	@ApiPropertyOptional({
		description: 'Описание группы',
		example: 'Контакты, импортированные 01.02.2025'
	})
	@IsOptional()
	@IsString()
	description?: string

	@ApiPropertyOptional({
		description: 'Цвет группы в формате HEX',
		example: '#4A90E2'
	})
	@IsOptional()
	@IsString()
	color?: string
}

export class BulkCreateContactsDto {
	@ApiProperty({
		description: 'Массив контактов для создания',
		type: [ContactDataDto]
	})
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ContactDataDto)
	contacts: ContactDataDto[]

	@ApiPropertyOptional({
		description: 'Создавать ли новые поля, если они не существуют',
		default: false
	})
	@IsOptional()
	@IsBoolean()
	createNewFields?: boolean = false

	@ApiPropertyOptional({
		description: 'ID существующей группы для добавления контактов',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@IsOptional()
	@IsUUID('4')
	groupId?: string

	@ApiPropertyOptional({
		description: 'Данные для создания новой группы',
		type: CreateNewGroupDto
	})
	@IsOptional()
	@IsObject()
	@ValidateNested()
	@Type(() => CreateNewGroupDto)
	createNewGroup?: CreateNewGroupDto
}
