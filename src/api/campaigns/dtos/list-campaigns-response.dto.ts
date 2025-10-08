import { ApiProperty } from '@nestjs/swagger'

import { CampaignListItemDto } from './campaign-list-item.dto'

export class ListCampaignsResponseDto {
	@ApiProperty({ description: 'Текущая страница', example: 1 })
	page: number

	@ApiProperty({ description: 'Размер страницы', example: 25 })
	limit: number

	@ApiProperty({ description: 'Общее количество элементов', example: 100 })
	total: number

	@ApiProperty({
		description: 'Элементы списка кампаний',
		type: [CampaignListItemDto]
	})
	items: CampaignListItemDto[]
}
