import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
	IsIn,
	IsInt,
	IsISO8601,
	IsOptional,
	IsString,
	Max,
	Min
} from 'class-validator'

const STATUSES = [
	'DRAFT',
	'QUEUED',
	'SCHEDULED',
	'SENDING',
	'SENT',
	'CANCELED'
] as const
export type CampaignStatusFilter = (typeof STATUSES)[number]

const SORT_FIELDS = [
	'createdAt',
	'updatedAt',
	'scheduledAt',
	'name',
	'status'
] as const
export type CampaignsSortBy = (typeof SORT_FIELDS)[number]
const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export class ListCampaignsQueryDto {
	@ApiPropertyOptional({
		enum: STATUSES,
		isArray: true,
		description: 'Статусы кампаний для фильтрации'
	})
	@IsOptional()
	@IsIn(STATUSES as unknown as string[], { each: true })
	status?: CampaignStatusFilter | CampaignStatusFilter[]

	@ApiPropertyOptional({ description: 'Поиск по названию кампании' })
	@IsOptional()
	@IsString()
	search?: string

	@ApiPropertyOptional({ description: 'Дата от (ISO 8601) по createdAt' })
	@IsOptional()
	@IsISO8601()
	from?: string

	@ApiPropertyOptional({ description: 'Дата до (ISO 8601) по createdAt' })
	@IsOptional()
	@IsISO8601()
	to?: string

	@ApiPropertyOptional({ description: 'Номер страницы (1..)', default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number = 1

	@ApiPropertyOptional({
		description: 'Размер страницы (1..100)',
		default: 25
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number = 25

	@ApiPropertyOptional({
		enum: SORT_FIELDS,
		description: 'Поле сортировки',
		default: 'createdAt'
	})
	@IsOptional()
	@IsIn(SORT_FIELDS as unknown as string[])
	sortBy?: CampaignsSortBy = 'createdAt'

	@ApiPropertyOptional({
		enum: SORT_ORDERS,
		description: 'Направление сортировки',
		default: 'desc'
	})
	@IsOptional()
	@IsIn(SORT_ORDERS as unknown as string[])
	sortOrder?: SortOrder = 'desc'
}
