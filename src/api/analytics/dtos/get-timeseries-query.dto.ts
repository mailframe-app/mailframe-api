import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
	IsEnum,
	IsISO8601,
	IsOptional,
	IsString,
	IsUUID
} from 'class-validator'

export enum TimeseriesMetric {
	SENT = 'sent',
	OPENED = 'opened',
	CLICKED = 'clicked'
}

export enum TimeseriesBucket {
	HOUR = 'hour',
	DAY = 'day'
}

export class GetTimeseriesQueryDto {
	@ApiProperty({ enum: TimeseriesMetric, description: 'Метрика' })
	@IsEnum(TimeseriesMetric)
	metric!: TimeseriesMetric

	@ApiProperty({ enum: TimeseriesBucket, description: 'Размер бакета' })
	@IsEnum(TimeseriesBucket)
	bucket!: TimeseriesBucket

	@ApiProperty({ description: 'Начало периода (ISO-8601, UTC)' })
	@IsISO8601()
	from!: string

	@ApiProperty({ description: 'Конец периода (ISO-8601, UTC)' })
	@IsISO8601()
	to!: string

	@ApiPropertyOptional({ description: 'Фильтр по кампании (UUID)' })
	@IsOptional()
	@IsUUID()
	campaignId?: string

	@ApiPropertyOptional({
		description: 'Часовой пояс (для фронта; агрегации в UTC)'
	})
	@IsOptional()
	@IsString()
	tz?: string
}
