import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

export class GetEngagementDistributionQueryDto {
	@ApiPropertyOptional({
		description: 'Количество бинов гистограммы (2..100)',
		example: 20,
		default: 20
	})
	@IsOptional()
	@Transform(({ value }) => (value !== undefined ? Number(value) : value))
	@IsInt()
	@Min(2)
	@Max(100)
	bins?: number

	@ApiPropertyOptional({
		description: 'Часовой пояс (для фронта; не влияет на расчёт)',
		example: 'UTC'
	})
	@IsOptional()
	@IsString()
	tz?: string
}
