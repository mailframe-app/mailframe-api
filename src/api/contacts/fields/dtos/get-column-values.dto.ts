import { ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsString, MaxLength } from 'class-validator'

export class GetColumnValuesQueryDto {
	@ApiProperty({
		description: 'Поисковый запрос для фильтрации значений',
		example: 'Москва',
		required: false
	})
	@IsOptional()
	@IsString()
	@MaxLength(100)
	search?: string
}

export class ColumnValueDto {
	@ApiProperty({
		description: 'Значение поля',
		example: 'Москва'
	})
	value: string

	@ApiProperty({
		description:
			'Отображаемое название (для SELECT полей может отличаться от value)',
		example: 'Москва'
	})
	label: string

	@ApiProperty({
		description:
			'Количество контактов с этим значением. Используется для отображения в UI фильтров: "Москва (25)"',
		example: 15
	})
	count: number
}

export class GetColumnValuesResponseDto {
	@ApiProperty({
		description: 'Ключ поля',
		example: 'city'
	})
	fieldKey: string

	@ApiProperty({
		description: 'Тип поля',
		example: 'TEXT',
		enum: [
			'TEXT',
			'EMAIL',
			'PHONE',
			'URL',
			'DATE',
			'NUMBER',
			'TEXTAREA',
			'SELECT'
		]
	})
	fieldType: string

	@ApiProperty({
		description: 'Массив уникальных значений поля',
		type: [ColumnValueDto]
	})
	values: ColumnValueDto[]
}
