import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	ArrayNotEmpty,
	IsArray,
	IsBoolean,
	IsEnum,
	IsOptional,
	IsString,
	ValidateNested
} from 'class-validator'

import { ContactFieldType } from '@/generated/client'

// DTO для валидации SELECT полей
export class ValidateSelectFieldsDto {
	@ApiProperty({
		description: 'Объект с парами ключ-значение полей для валидации',
		example: {
			clientStatus: 'lead',
			skills: ['javascript', 'react'],
			priority: 'high'
		}
	})
	fieldsToValidate: Record<string, any>

	@ApiProperty({
		description: 'Строгая валидация (true) или с предупреждениями (false)',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean({ message: 'strictMode должно быть boolean' })
	strictMode?: boolean
}

export class SelectFieldValidationErrorDto {
	@ApiProperty({ example: 'clientStatus' })
	fieldKey: string

	@ApiProperty({ example: 'Статус клиента' })
	fieldName: string

	@ApiProperty({ example: 'invalid_status' })
	invalidValue: string | string[]

	@ApiProperty({ example: ['lead', 'client', 'partner'] })
	availableOptions: string[]

	@ApiProperty({
		example:
			"Поле 'Статус клиента': значение 'invalid_status' не найдено в списке допустимых опций"
	})
	errorMessage: string

	@ApiProperty({ example: 'error', enum: ['error', 'warning'] })
	severity: 'error' | 'warning'
}

export class ValidateSelectFieldsResponseDto {
	@ApiProperty({ example: true })
	isValid: boolean

	@ApiProperty({ type: [SelectFieldValidationErrorDto] })
	errors: SelectFieldValidationErrorDto[]

	@ApiProperty({ type: [SelectFieldValidationErrorDto] })
	warnings: SelectFieldValidationErrorDto[]

	@ApiProperty({ example: true })
	canProceed: boolean
}

// DTO для анализа TEXT поля
export class TextFieldValueAnalysisDto {
	@ApiProperty({ example: 'Москва' })
	value: string

	@ApiProperty({ example: 15 })
	count: number

	@ApiProperty({ example: 23.5 })
	percentage: number

	@ApiProperty({ example: 'москва' })
	normalizedValue: string
}

export class SuggestedSelectOptionDto {
	@ApiProperty({ example: 'moscow' })
	value: string

	@ApiProperty({ example: 'Москва' })
	label: string

	@ApiProperty({ example: ['Москва', 'москва', 'МСК'] })
	mergeValues: string[]

	@ApiProperty({ example: 20 })
	totalCount: number
}

export class DuplicateGroupDto {
	@ApiProperty({ example: 'москва' })
	normalizedValue: string

	@ApiProperty({ example: ['Москва', 'москва', 'МСК'] })
	originalValues: string[]

	@ApiProperty({ example: 20 })
	totalCount: number
}

export class ConversionRecommendationDto {
	@ApiProperty({ example: true })
	isRecommended: boolean

	@ApiProperty({
		example:
			'Рекомендуется конвертация: найдено 5 групп дублирующихся значений'
	})
	reason: string

	@ApiProperty({ type: [DuplicateGroupDto] })
	duplicateGroups: DuplicateGroupDto[]
}

export class AnalyzeTextFieldValuesResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'city' })
	fieldKey: string

	@ApiProperty({ example: 'Город' })
	fieldName: string

	@ApiProperty({ example: 150 })
	totalContacts: number

	@ApiProperty({ example: 120 })
	contactsWithValues: number

	@ApiProperty({ example: 30 })
	emptyValues: number

	@ApiProperty({ type: [TextFieldValueAnalysisDto] })
	uniqueValues: TextFieldValueAnalysisDto[]

	@ApiProperty({ type: [SuggestedSelectOptionDto] })
	suggestedOptions: SuggestedSelectOptionDto[]

	@ApiProperty({ type: ConversionRecommendationDto })
	conversionRecommendation: ConversionRecommendationDto
}

// DTO для конвертации TEXT в SELECT
export class SelectOptionMappingDto {
	@ApiProperty({
		description: 'Новое значение для SELECT поля',
		example: 'moscow'
	})
	@IsString({ message: 'value должно быть строкой' })
	value: string

	@ApiProperty({
		description: 'Отображаемый label',
		example: 'Москва'
	})
	@IsString({ message: 'label должно быть строкой' })
	label: string

	@ApiProperty({
		description:
			'Исходные TEXT значения, которые будут заменены на это значение',
		example: ['Москва', 'москва', 'МСК', 'Московская обл.']
	})
	@IsArray({ message: 'mergeValues должно быть массивом' })
	@ArrayNotEmpty({ message: 'mergeValues не может быть пустым' })
	@IsString({
		each: true,
		message: 'Каждое значение в mergeValues должно быть строкой'
	})
	mergeValues: string[]
}

export class ConvertTextToSelectFieldDto {
	@ApiProperty({
		description: 'Ключ поля для конвертации',
		example: 'city'
	})
	@IsString({ message: 'fieldKey должно быть строкой' })
	fieldKey: string

	@ApiProperty({
		description: 'Новые опции для SELECT поля',
		type: [SelectOptionMappingDto]
	})
	@IsArray({ message: 'selectOptions должно быть массивом' })
	@ArrayNotEmpty({ message: 'selectOptions не может быть пустым' })
	@ValidateNested({ each: true })
	@Type(() => SelectOptionMappingDto)
	selectOptions: SelectOptionMappingDto[]

	@ApiProperty({
		description: 'Поддерживать ли множественный выбор',
		example: false,
		required: false
	})
	@IsOptional()
	@IsBoolean({ message: 'allowMultiple должно быть boolean' })
	allowMultiple?: boolean

	@ApiProperty({
		description:
			'Что делать с значениями, которые не попали ни в одну группу',
		enum: ['keep', 'clear', 'error'],
		example: 'keep'
	})
	@IsEnum(['keep', 'clear', 'error'], {
		message: 'unmappedValuesAction должно быть одним из: keep, clear, error'
	})
	unmappedValuesAction: 'keep' | 'clear' | 'error'

	@ApiProperty({
		description:
			'Значение по умолчанию для немаппированных значений (если action = keep)',
		example: 'other',
		required: false
	})
	@IsOptional()
	@IsString({ message: 'defaultValueForUnmapped должно быть строкой' })
	defaultValueForUnmapped?: string
}

export class UnmappedValueDto {
	@ApiProperty({ example: 'Неизвестный город' })
	value: string

	@ApiProperty({ example: 3 })
	count: number

	@ApiProperty({ example: 'kept', enum: ['kept', 'cleared', 'defaulted'] })
	action: 'kept' | 'cleared' | 'defaulted'
}

export class ConversionStatsDto {
	@ApiProperty({ example: 120 })
	totalContacts: number

	@ApiProperty({ example: 115 })
	contactsUpdated: number

	@ApiProperty({ example: 110 })
	valuesConverted: number

	@ApiProperty({ type: [UnmappedValueDto] })
	unmappedValues: UnmappedValueDto[]
}

export class ConvertedFieldDto {
	@ApiProperty({ example: 'field-uuid' })
	id: string

	@ApiProperty({ example: 'Город' })
	name: string

	@ApiProperty({ example: 'city' })
	key: string

	@ApiProperty({ example: ContactFieldType.SELECT })
	fieldType: ContactFieldType

	@ApiProperty({
		example: {
			options: [
				{ value: 'moscow', label: 'Москва' },
				{ value: 'spb', label: 'Санкт-Петербург' }
			],
			allowMultiple: false
		}
	})
	fieldMetadata: any
}

export class ConvertTextToSelectFieldResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({
		example:
			"Поле 'Город' успешно конвертировано в SELECT. Обновлено 115 контактов"
	})
	message: string

	@ApiProperty({ example: 'field-uuid' })
	fieldId: string

	@ApiProperty({ example: 'city' })
	fieldKey: string

	@ApiProperty({ type: ConvertedFieldDto })
	convertedField: ConvertedFieldDto

	@ApiProperty({ type: ConversionStatsDto })
	conversionStats: ConversionStatsDto
}

// DTO для добавления опции в SELECT поле
export class SelectOptionDto {
	@ApiProperty({
		description: 'Значение опции (уникальный ключ)',
		example: 'ekaterinburg'
	})
	@IsString({ message: 'value должно быть строкой' })
	value: string

	@ApiProperty({
		description: 'Отображаемый текст опции',
		example: 'Екатеринбург'
	})
	@IsString({ message: 'label должно быть строкой' })
	label: string
}

export class AddSelectFieldOptionDto {
	@ApiProperty({
		description: 'Ключ SELECT поля',
		example: 'city'
	})
	@IsString({ message: 'fieldKey должно быть строкой' })
	fieldKey: string

	@ApiProperty({
		description: 'Новая опция для добавления',
		type: SelectOptionDto
	})
	@ValidateNested()
	@Type(() => SelectOptionDto)
	newOption: SelectOptionDto
}

export class AddSelectFieldOptionFromLabelDto {
	@ApiProperty({
		description: 'Ключ SELECT поля',
		example: 'city'
	})
	@IsString({ message: 'fieldKey должно быть строкой' })
	fieldKey: string

	@ApiProperty({
		description:
			'Название новой опции (value будет сгенерирован автоматически)',
		example: 'Екатеринбург'
	})
	@IsString({ message: 'label должно быть строкой' })
	label: string
}

export class AddedOptionDto {
	@ApiProperty({ example: 'ekaterinburg' })
	value: string

	@ApiProperty({ example: 'Екатеринбург' })
	label: string
}

export class AddSelectFieldOptionResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({
		example: "Опция 'Екатеринбург' успешно добавлена в поле 'Город'"
	})
	message: string

	@ApiProperty({ example: 'field-uuid' })
	fieldId: string

	@ApiProperty({ example: 'city' })
	fieldKey: string

	@ApiProperty({ type: AddedOptionDto })
	addedOption: AddedOptionDto

	@ApiProperty({ example: 5 })
	totalOptions: number

	@ApiProperty({
		example: {
			options: [
				{ value: 'moscow', label: 'Москва' },
				{ value: 'spb', label: 'Санкт-Петербург' },
				{ value: 'ekaterinburg', label: 'Екатеринбург' }
			],
			allowMultiple: false
		}
	})
	updatedMetadata: any
}
