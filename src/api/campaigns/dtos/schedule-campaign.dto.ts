import { ApiProperty } from '@nestjs/swagger'
import { IsISO8601 } from 'class-validator'

export class ScheduleCampaignDto {
	@ApiProperty({ description: 'Дата/время запуска (ISO 8601)' })
	@IsISO8601()
	scheduledAt!: string
}
