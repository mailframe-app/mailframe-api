import { ApiProperty } from '@nestjs/swagger'

import { PeriodDto } from './get-summary-response.dto'

export class GetFunnelResponseDto {
	@ApiProperty({ description: 'Период выборки', type: PeriodDto })
	period: PeriodDto

	@ApiProperty({ description: 'Всего получателей', example: 12000 })
	recipients: number
	@ApiProperty({ description: 'Отправлено', example: 11500 })
	sent: number
	@ApiProperty({ description: 'Открытий', example: 4800 })
	opens: number
	@ApiProperty({ description: 'Кликов', example: 1600 })
	clicks: number
	@ApiProperty({ description: 'Отписок', example: 120 })
	unsubs: number
	@ApiProperty({ description: 'Провалов отправки', example: 500 })
	failed: number
}
