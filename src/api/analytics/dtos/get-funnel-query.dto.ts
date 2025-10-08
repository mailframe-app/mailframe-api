import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsISO8601, IsOptional, IsString } from 'class-validator'

export class GetFunnelQueryDto {
	@ApiPropertyOptional({
		description: 'Начало периода (ISO-8601, UTC)',
		example: '2025-08-01T00:00:00.000Z'
	})
	@IsOptional()
	@IsISO8601()
	from?: string

	@ApiPropertyOptional({
		description: 'Конец периода (ISO-8601, UTC)',
		example: '2025-08-13T23:59:59.999Z'
	})
	@IsOptional()
	@IsISO8601()
	to?: string

	@ApiPropertyOptional({
		description: 'Часовой пояс (для фронта; агрегации в UTC)',
		example: 'UTC'
	})
	@IsOptional()
	@IsString()
	@Transform(({ value }) =>
		typeof value === 'string' ? value.trim() : value
	)
	tz?: string
}
