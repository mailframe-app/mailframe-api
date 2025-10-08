import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator'

const LOG_STATUSES = ['PENDING', 'SENT', 'FAILED', 'OPENED', 'CLICKED'] as const
export type LogStatusFilter = (typeof LOG_STATUSES)[number]

export class GetCampaignLogsQueryDto {
	@ApiPropertyOptional({
		enum: LOG_STATUSES,
		description: 'Фильтр по статусу лога'
	})
	@IsOptional()
	@IsIn(LOG_STATUSES as unknown as string[])
	status?: LogStatusFilter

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
}
