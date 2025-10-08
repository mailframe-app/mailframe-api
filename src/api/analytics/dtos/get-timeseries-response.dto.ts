import { ApiProperty } from '@nestjs/swagger'

import { TimeseriesBucket, TimeseriesMetric } from './get-timeseries-query.dto'

export class TimeseriesPointDto {
	@ApiProperty({
		description: 'Метка времени (ISO-8601, UTC)',
		example: '2025-08-01T00:00:00.000Z'
	})
	t: string
	@ApiProperty({ description: 'Значение метрики в бакете', example: 120 })
	value: number
}

export class GetTimeseriesResponseDto {
	@ApiProperty({
		enum: TimeseriesMetric,
		description: 'Метрика',
		example: 'opened'
	})
	metric: TimeseriesMetric
	@ApiProperty({
		enum: TimeseriesBucket,
		description: 'Размер бакета',
		example: 'day'
	})
	bucket: TimeseriesBucket
	@ApiProperty({ description: 'Точки таймсерии', type: [TimeseriesPointDto] })
	points: TimeseriesPointDto[]
}
