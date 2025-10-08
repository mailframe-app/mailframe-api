import { ApiProperty } from '@nestjs/swagger'

export class EngagementBinDto {
	@ApiProperty({
		description: 'Диапазон значения score [min, max]',
		example: [0, 10],
		isArray: true,
		type: Number
	})
	range: [number, number]

	@ApiProperty({
		description: 'Количество контактов в диапазоне',
		example: 120
	})
	count: number
}

export class GetEngagementDistributionResponseDto {
	@ApiProperty({
		description: 'Минимально наблюдаемое значение score',
		example: 0
	})
	min: number

	@ApiProperty({
		description: 'Максимально наблюдаемое значение score',
		example: 350
	})
	max: number

	@ApiProperty({
		description: 'Гистограмма распределения',
		type: [EngagementBinDto]
	})
	bins: EngagementBinDto[]
}
