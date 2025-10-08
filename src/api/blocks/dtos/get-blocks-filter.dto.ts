import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsArray,
	IsBoolean,
	IsIn,
	IsOptional,
	IsString,
	Length
} from 'class-validator'

export class GetBlocksFilterDto {
	@ApiPropertyOptional({
		description: 'Фильтр блоков по slug тегов (через запятую)',
		example: 'btn,header,footer'
	})
	@IsOptional()
	@Transform(({ value }) => {
		if (!value) return undefined
		if (Array.isArray(value)) return value as string[]
		return (value as string).split(',').map((slug: string) => slug.trim())
	})
	@IsArray()
	@IsString({ each: true })
	tags?: string[]

	@ApiPropertyOptional({
		description: 'Фильтр для показа только избранных блоков',
		required: false
	})
	@IsOptional()
	@IsBoolean()
	@Transform(({ value }) => value === 'true' || value === true)
	favoritesOnly?: boolean

	@ApiPropertyOptional({
		description:
			'Поиск по тексту: ищет совпадения в названии блока и именах тегов',
		example: 'кнопка'
	})
	@IsOptional()
	@IsString()
	@Length(1, 100)
	search?: string

	@ApiPropertyOptional({
		description:
			"Поле для сортировки. Допустимые значения: 'name', 'createdAt', 'updatedAt'",
		default: 'createdAt'
	})
	@IsOptional()
	@IsIn(['name', 'createdAt', 'updatedAt'])
	sortBy?: 'name' | 'createdAt' | 'updatedAt' = 'createdAt'

	@ApiPropertyOptional({
		description: "Порядок сортировки: 'asc' или 'desc'",
		default: 'desc'
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder?: 'asc' | 'desc' = 'desc'
}
