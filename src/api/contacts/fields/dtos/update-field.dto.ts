import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsBoolean,
	IsEnum,
	IsInt,
	IsOptional,
	IsString,
	Matches,
	Max,
	Min,
	ValidateNested
} from 'class-validator'

import { ContactFieldType } from '@/generated/client'

import { FieldMetadataDto } from './create-field.dto'

export class UpdateFieldDto {
	@ApiProperty({
		description: 'Новое название поля',
		example: 'Статус клиента (обновленный)',
		required: false
	})
	@IsOptional()
	@IsString()
	name?: string

	@ApiProperty({
		description: 'Новый ключ поля (только для пользовательских полей)',
		example: 'updatedClientStatus',
		required: false
	})
	@IsOptional()
	@IsString()
	@Matches(/^[a-zA-Z][a-zA-Z0-9_]*$/, {
		message:
			'Ключ поля может содержать только латинские буквы, цифры и подчеркивания, должен начинаться с буквы'
	})
	key?: string

	@ApiProperty({
		description: 'Новый тип поля (только для пользовательских полей)',
		enum: ContactFieldType,
		example: ContactFieldType.SELECT,
		required: false
	})
	@IsOptional()
	@IsEnum(ContactFieldType, { message: 'Некорректный тип поля' })
	fieldType?: ContactFieldType

	@ApiProperty({
		description: 'Обязательное поле при создании контакта',
		example: true,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	isRequired?: boolean

	@ApiProperty({
		description: 'Видимость поля в таблице',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean()
	isVisible?: boolean

	@ApiProperty({
		description: 'Ширина колонки в пикселях',
		example: 200,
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
		description: 'Обновленные метаданные поля',
		type: FieldMetadataDto,
		required: false
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => FieldMetadataDto)
	fieldMetadata?: FieldMetadataDto
}

export class UpdateFieldResponseDto {
	@ApiProperty({
		description: 'Статус операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате',
		example: 'Поле успешно обновлено'
	})
	message: string

	@ApiProperty({
		description: 'Обновленные данные поля'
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
