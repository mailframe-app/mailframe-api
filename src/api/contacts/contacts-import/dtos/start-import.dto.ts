import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsBoolean,
	IsIn,
	IsNotEmpty,
	IsObject,
	IsOptional,
	IsString,
	IsUUID,
	ValidateNested
} from 'class-validator'

import { ContactFieldType } from '@/generated/client'

class CreateNewFieldDto {
	@ApiProperty({ description: 'Ключ нового поля', example: 'department' })
	@IsString()
	@IsNotEmpty()
	key: string

	@ApiProperty({ description: 'Название нового поля', example: 'Отдел' })
	@IsString()
	@IsNotEmpty()
	name: string

	@ApiProperty({
		description: 'Тип нового поля',
		enum: ContactFieldType,
		example: ContactFieldType.TEXT
	})
	@IsString()
	@IsNotEmpty()
	fieldType: ContactFieldType
}

class MappingItemDto {
	@ApiProperty({
		description: 'Ключ существующего поля CRM',
		example: 'fullName'
	})
	@IsString()
	@IsNotEmpty()
	fieldKey: string

	@ApiPropertyOptional({
		description: 'Создание нового поля при отсутствии',
		type: CreateNewFieldDto
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => CreateNewFieldDto)
	createNewField?: CreateNewFieldDto
}

class CreateNewGroupDto {
	@ApiProperty({
		description: 'Название новой группы',
		example: 'Импорт 2025-08'
	})
	@IsString()
	@IsNotEmpty()
	name: string

	@ApiPropertyOptional({
		description: 'Описание группы',
		example: 'Контакты из CSV'
	})
	@IsOptional()
	@IsString()
	description?: string
}

export class StartImportDto {
	@ApiProperty({
		description: 'Маппинг заголовков файла к полям CRM',
		type: Object
	})
	@IsObject()
	mapping: Record<string, MappingItemDto>

	@ApiProperty({
		description: 'Стратегия обновления существующих контактов',
		enum: ['insert', 'update_mapped', 'replace_mapped'],
		example: 'update_mapped'
	})
	@IsIn(['insert', 'update_mapped', 'replace_mapped'])
	updateStrategy: 'insert' | 'update_mapped' | 'replace_mapped'

	@ApiPropertyOptional({
		description: 'Создавать новые поля автоматически',
		default: false
	})
	@IsOptional()
	@IsBoolean()
	createNewFields?: boolean

	@ApiPropertyOptional({
		description: 'Восстанавливать мягко удалённых контактов',
		default: false
	})
	@IsOptional()
	@IsBoolean()
	restoreSoftDeleted?: boolean

	@ApiPropertyOptional({ description: 'ID существующей группы' })
	@IsOptional()
	@IsUUID()
	groupId?: string

	@ApiPropertyOptional({
		description: 'Данные для создания новой группы',
		type: CreateNewGroupDto
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => CreateNewGroupDto)
	createNewGroup?: CreateNewGroupDto

	@ApiPropertyOptional({
		description: 'Режим назначения групп',
		enum: ['add', 'replace'],
		default: 'add'
	})
	@IsOptional()
	@IsIn(['add', 'replace'])
	groupMode?: 'add' | 'replace'

	@ApiPropertyOptional({
		description: 'Игнорировать пустые значения',
		default: true
	})
	@IsOptional()
	@IsBoolean()
	ignoreEmptyValues?: boolean

	@ApiPropertyOptional({
		description: 'Поведение при дубликатах колонок на один fieldKey',
		enum: ['last_wins', 'first_wins'],
		default: 'last_wins'
	})
	@IsOptional()
	@IsIn(['last_wins', 'first_wins'])
	valueMerge?: 'last_wins' | 'first_wins'
}
