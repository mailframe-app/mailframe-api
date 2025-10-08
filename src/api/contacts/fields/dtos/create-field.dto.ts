import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsArray,
	IsBoolean,
	IsEnum,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Matches,
	Max,
	Min,
	ValidateNested
} from 'class-validator'

import { ContactFieldType } from '@/generated/client'

export class FieldOptionDto {
	@ApiProperty({
		description: 'Значение опции',
		example: 'lead'
	})
	@IsString()
	@IsNotEmpty()
	value: string

	@ApiProperty({
		description: 'Отображаемое название опции',
		example: 'Лид'
	})
	@IsString()
	@IsNotEmpty()
	label: string
}

export class FieldMetadataDto {
	@ApiProperty({
		description: 'Опции для SELECT поля',
		type: [FieldOptionDto],
		required: false
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => FieldOptionDto)
	options?: FieldOptionDto[]

	@ApiProperty({
		description: 'Разрешить множественный выбор для SELECT поля',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	allowMultiple?: boolean

	@ApiProperty({
		description: 'Отключить автодополнение для поля',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	disableSuggestions?: boolean
}

export class CreateFieldDto {
	@ApiProperty({
		description: 'Название поля',
		example: 'Статус клиента'
	})
	@IsString()
	@IsNotEmpty({ message: 'Название поля обязательно' })
	name: string

	@ApiProperty({
		description:
			'Ключ поля (только латинские буквы, цифры и подчеркивания)',
		example: 'clientStatus'
	})
	@IsString()
	@IsNotEmpty({ message: 'Ключ поля обязателен' })
	@Matches(/^[a-zA-Z][a-zA-Z0-9_]*$/, {
		message:
			'Ключ поля может содержать только латинские буквы, цифры и подчеркивания, должен начинаться с буквы'
	})
	key: string

	@ApiProperty({
		description: 'Тип поля',
		enum: ContactFieldType,
		example: ContactFieldType.SELECT
	})
	@IsEnum(ContactFieldType, { message: 'Некорректный тип поля' })
	fieldType: ContactFieldType

	@ApiProperty({
		description: 'Обязательное поле при создании контакта',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	isRequired?: boolean

	@ApiProperty({
		description: 'Видимость поля в таблице',
		example: true,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	isVisible?: boolean

	@ApiProperty({
		description: 'Ширина колонки в пикселях',
		example: 150,
		minimum: 50,
		maximum: 500,
		required: false
	})
	@IsOptional()
	@IsInt()
	@Min(50, { message: 'Минимальная ширина колонки 50px' })
	@Max(500, { message: 'Максимальная ширина колонки 500px' })
	columnWidth?: number

	@ApiProperty({
		description: 'Метаданные поля (для SELECT полей - опции)',
		type: FieldMetadataDto,
		required: false
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => FieldMetadataDto)
	fieldMetadata?: FieldMetadataDto
}

export class CreateFieldResponseDto {
	@ApiProperty({
		description: 'Статус операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате',
		example: 'Поле успешно создано'
	})
	message: string

	@ApiProperty({
		description: 'Данные созданного поля'
	})
	field: {
		id: string
		name: string
		key: string
		fieldType: ContactFieldType
		isRequired: boolean
		isVisible: boolean
		sortOrder: number
		columnWidth: number
		isSystem: boolean
		fieldMetadata: any
	}
}
