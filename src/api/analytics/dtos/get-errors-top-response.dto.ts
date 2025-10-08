import { ApiProperty } from '@nestjs/swagger'

import { PeriodDto } from './get-summary-response.dto'

export class ErrorTopItemDto {
	@ApiProperty({
		description: 'Текст ошибки',
		example: '[HARD] Invalid login'
	})
	message: string
	@ApiProperty({ description: 'Количество', example: 120 })
	count: number
	@ApiProperty({ description: 'Доля от всех FAILED (0..1)', example: 0.34 })
	share: number
	@ApiProperty({
		description: 'Время последнего появления',
		required: false,
		example: '2025-08-12T12:01:00.000Z',
		nullable: true
	})
	lastAt?: Date | null
}

export class GetErrorsTopResponseDto {
	@ApiProperty({ description: 'Период выборки', type: PeriodDto })
	period: PeriodDto

	@ApiProperty({ description: 'Топ ошибок', type: [ErrorTopItemDto] })
	items: ErrorTopItemDto[]
}
