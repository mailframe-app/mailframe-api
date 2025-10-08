import { ApiProperty } from '@nestjs/swagger'

export class SendingPerformancePointDto {
	@ApiProperty({
		description: 'Метка времени (ISO-8601, UTC)',
		example: '2025-08-12T10:00:00.000Z'
	})
	t: string
	@ApiProperty({
		description: 'Количество отправленных в бакете',
		example: 252
	})
	sent: number
}

export class GetSendingPerformanceResponseDto {
	@ApiProperty({
		description: 'Средняя скорость отправки (сообщений в минуту) за период',
		example: 42.3
	})
	avgSendRatePerMin: number
	@ApiProperty({
		description: 'Точки для графика скорости отправки',
		type: [SendingPerformancePointDto]
	})
	timeseries: SendingPerformancePointDto[]
}
