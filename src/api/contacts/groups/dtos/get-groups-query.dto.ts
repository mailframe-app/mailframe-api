import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

export class GetGroupsQueryDto {
	@ApiPropertyOptional({
		description: 'Номер страницы',
		default: 1,
		minimum: 1
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number = 1

	@ApiPropertyOptional({
		description: 'Количество на странице',
		default: 20,
		minimum: 1,
		maximum: 100
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number = 20

	@ApiPropertyOptional({
		description: 'Поиск по названию группы'
	})
	@IsOptional()
	@IsString()
	search?: string

	@ApiPropertyOptional({
		description: 'Поле для сортировки',
		enum: ['name', 'createdAt', 'updatedAt'],
		default: 'name'
	})
	@IsOptional()
	@IsIn(['name', 'createdAt', 'updatedAt'])
	sortBy?: 'name' | 'createdAt' | 'updatedAt' = 'name'

	@ApiPropertyOptional({
		description: 'Порядок сортировки',
		enum: ['asc', 'desc'],
		default: 'asc'
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	order?: 'asc' | 'desc' = 'asc'
}
