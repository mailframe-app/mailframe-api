import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsArray, IsIn, IsOptional, IsString, Length } from 'class-validator'

export class GetTemplatesQueryDto {
	@ApiPropertyOptional({
		description: 'Вкладка для отображения: мои шаблоны или библиотека',
		default: 'my',
		enum: ['my', 'library']
	})
	@IsOptional()
	@IsIn(['my', 'library'])
	tab?: 'my' | 'library' = 'my'

	@ApiPropertyOptional({
		description: 'Фильтр шаблонов по slug тегов (через запятую)',
		example: 'newsletter,promo,welcome'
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
		description: 'Поиск по тексту: ищет совпадения в названии шаблона',
		example: 'новостная рассылка'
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
