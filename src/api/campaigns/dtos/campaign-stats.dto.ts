import { ApiProperty } from '@nestjs/swagger'

export class CampaignErrorAggregateDto {
	@ApiProperty({ description: 'Текст ошибки' })
	message: string
	@ApiProperty({ description: 'Количество' })
	count: number
	@ApiProperty({ description: 'Доля от всех FAILED (0..1)' })
	share: number
	@ApiProperty({ description: 'Время последнего появления', required: false })
	lastAt: Date | null
}

export class CampaignStatsDto {
	@ApiProperty()
	campaignId: string
	@ApiProperty()
	recipientsCount: number
	@ApiProperty()
	sentCount: number
	@ApiProperty()
	failedCount: number
	@ApiProperty()
	opensCount: number
	@ApiProperty()
	clicksCount: number
	@ApiProperty()
	unsubscribesCount: number
	@ApiProperty({ description: 'Создано' })
	createdAt: Date
	@ApiProperty({ description: 'Обновлено', required: false })
	updatedAt?: Date
	@ApiProperty({
		description: 'Топ ошибок',
		required: false,
		type: [CampaignErrorAggregateDto]
	})
	errorsTop?: CampaignErrorAggregateDto[]
}
