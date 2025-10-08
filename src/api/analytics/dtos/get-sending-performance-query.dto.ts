import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator'

export enum SendingBucket {
	HOUR = 'hour',
	DAY = 'day'
}

export class GetSendingPerformanceQueryDto {
	@ApiProperty({ enum: SendingBucket, description: 'Размер бакета' })
	@IsEnum(SendingBucket)
	bucket!: SendingBucket

	@ApiProperty({ description: 'Начало периода (ISO-8601, UTC)' })
	@IsISO8601()
	from!: string

	@ApiProperty({ description: 'Конец периода (ISO-8601, UTC)' })
	@IsISO8601()
	to!: string

	@ApiPropertyOptional({
		description: 'Часовой пояс (для фронта; агрегации в UTC)',
		example: 'UTC'
	})
	@IsOptional()
	@IsString()
	tz?: string
}
