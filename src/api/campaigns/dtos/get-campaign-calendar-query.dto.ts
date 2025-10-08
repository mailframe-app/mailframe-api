import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
	IsIn,
	IsInt,
	IsISO8601,
	IsOptional,
	IsString,
	IsUUID,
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
export type CampaignCalendarStatus = (typeof STATUSES)[number]

const VIEWS = ['events', 'summary'] as const
export type CampaignCalendarView = (typeof VIEWS)[number]

const GROUPS = ['day', 'week', 'month'] as const
export type CampaignCalendarGroupBy = (typeof GROUPS)[number]

export class GetCampaignCalendarQueryDto {
	@ApiPropertyOptional({
		description: 'Дата от (ISO 8601) для окна календаря',
		example: '2025-09-01T00:00:00.000Z'
	})
	@IsISO8601()
	from!: string

	@ApiPropertyOptional({
		description: 'Дата до (ISO 8601) для окна календаря',
		example: '2025-09-30T23:59:59.999Z'
	})
	@IsISO8601()
	to!: string

	@ApiPropertyOptional({
		description: 'IANA таймзона для клиента (опционально)',
		example: 'Europe/Moscow'
	})
	@IsOptional()
	@IsString()
	tz?: string

	@ApiPropertyOptional({
		description: 'Статусы для фильтра',
		enum: STATUSES,
		isArray: true,
		example: ['SCHEDULED', 'SENDING', 'SENT']
	})
	@IsOptional()
	@Transform(({ value }) => {
		if (Array.isArray(value)) return value
		if (typeof value === 'string')
			return value
				.split(',')
				.map((s: string) => s.trim())
				.filter(Boolean)
		return undefined
	})
	@IsIn(STATUSES as unknown as string[], { each: true })
	statuses?: CampaignCalendarStatus[]

	@ApiPropertyOptional({
		description: 'Режим ответа: события или агрегированная сводка',
		enum: VIEWS,
		default: 'events'
	})
	@IsOptional()
	@IsIn(VIEWS as unknown as string[])
	view?: CampaignCalendarView = 'events'

	@ApiPropertyOptional({
		description: 'Группировка для сводки (только для view=summary)',
		enum: GROUPS,
		default: 'day'
	})
	@IsOptional()
	@IsIn(GROUPS as unknown as string[])
	groupBy?: CampaignCalendarGroupBy = 'day'

	@ApiPropertyOptional({ description: 'Поиск по названию кампании' })
	@IsOptional()
	@IsString()
	search?: string

	@ApiPropertyOptional({ description: 'Фильтр по группе контактов' })
	@IsOptional()
	@IsUUID()
	contactGroupId?: string

	@ApiPropertyOptional({ description: 'Фильтр по шаблону письма' })
	@IsOptional()
	@IsUUID()
	templateId?: string

	@ApiPropertyOptional({
		description: 'Лимит элементов (для view=events)',
		default: 1000,
		minimum: 1,
		maximum: 5000
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(5000)
	limit?: number = 1000

	@ApiPropertyOptional({
		description: 'Смещение (для view=events)',
		default: 0,
		minimum: 0
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(0)
	offset?: number = 0
}
