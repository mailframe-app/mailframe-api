import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'

export class GetCampaignStatsQueryDto {
	@ApiPropertyOptional({
		description: 'Лимит топ-ошибок',
		default: 5,
		minimum: 1,
		maximum: 50
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(50)
	errorsLimit?: number
}
