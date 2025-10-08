import { ApiProperty } from '@nestjs/swagger'

export class PeriodDto {
	@ApiProperty({
		description: 'Начало периода (ISO-8601, UTC)',
		example: '2025-07-14T12:00:42.444Z'
	})
	from: string

	@ApiProperty({
		description: 'Конец периода (ISO-8601, UTC)',
		example: '2025-08-13T12:00:42.444Z'
	})
	to: string
}

export class SummaryTotalsDto {
	@ApiProperty({ description: 'Всего получателей', example: 12000 })
	recipients: number
	@ApiProperty({ description: 'Отправлено', example: 11500 })
	sent: number
	@ApiProperty({ description: 'Провалов отправки', example: 500 })
	failed: number
	@ApiProperty({ description: 'Открытий', example: 4800 })
	opens: number
	@ApiProperty({ description: 'Кликов', example: 1600 })
	clicks: number
	@ApiProperty({ description: 'Отписок', example: 120 })
	unsubs: number
	@ApiProperty({ description: 'Количество кампаний в периоде', example: 6 })
	campaigns: number
	@ApiProperty({
		description: 'Всего контактов (не удалённых)',
		example: 1234
	})
	contactsTotal: number
	@ApiProperty({ description: 'Всего кампаний пользователя', example: 42 })
	campaignsTotal: number
}

export class SummaryRatesDto {
	@ApiProperty({
		description: 'Доставка: sent / recipients (0..1)',
		example: 0.9242
	})
	deliveryRate: number
	@ApiProperty({
		description: 'Открытия: opens / sent (0..1)',
		example: 0.5246
	})
	openRate: number
	@ApiProperty({ description: 'CTR: clicks / sent (0..1)', example: 0.3443 })
	ctr: number
	@ApiProperty({
		description: 'Click-to-open: clicks / opens (0..1)',
		example: 0.6563
	})
	clickToOpen: number
	@ApiProperty({
		description: 'Отписки: unsubs / sent (0..1)',
		example: 0.082
	})
	unsubRate: number
	@ApiProperty({
		description: 'Fail: failed / recipients (0..1)',
		example: 0.0758
	})
	failRate: number
}

export class GetSummaryResponseDto {
	@ApiProperty({ description: 'Период выборки', type: PeriodDto })
	period: PeriodDto

	@ApiProperty({ description: 'Тоталы за период', type: SummaryTotalsDto })
	totals: SummaryTotalsDto

	@ApiProperty({ description: 'Производные метрики', type: SummaryRatesDto })
	rates: SummaryRatesDto
}
