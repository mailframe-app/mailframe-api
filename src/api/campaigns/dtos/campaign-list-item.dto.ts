import { ApiProperty } from '@nestjs/swagger'

export class CampaignGroupRefDto {
	@ApiProperty({ description: 'ID группы получателей', example: 'g1' })
	id: string

	@ApiProperty({
		description: 'Название группы получателей',
		example: 'Активные'
	})
	name: string
}

export class CampaignListItemDto {
	@ApiProperty({ description: 'ID кампании', example: 'id1' })
	id: string

	@ApiProperty({
		description: 'Название кампании',
		example: 'Новая рассылка'
	})
	name: string

	@ApiProperty({ description: 'Статус кампании', example: 'SENT' })
	status: string

	@ApiProperty({
		description: 'Тема письма',
		example: 'Специальное предложение',
		required: false
	})
	subject?: string | null

	@ApiProperty({
		description: 'Дата создания',
		example: '2025-02-10T12:00:00Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата отправки',
		example: '2025-02-11T08:00:00Z',
		required: false
	})
	sentAt?: Date | null

	@ApiProperty({
		description: 'Дата запланированной отправки',
		example: '2025-02-12T09:00:00Z',
		required: false
	})
	scheduledAt?: Date | null

	@ApiProperty({
		description: 'Дата обновления',
		example: '2025-02-10T12:30:00Z'
	})
	updatedAt: Date

	@ApiProperty({ description: 'Количество получателей', example: 1000 })
	recipientsCount: number

	@ApiProperty({
		description: 'Количество успешно отправленных',
		example: 1000
	})
	sentCount: number

	@ApiProperty({ description: 'Количество открытий', example: 600 })
	opensCount: number

	@ApiProperty({
		description: 'Количество переходов по ссылкам',
		example: 120
	})
	clicksCount: number

	@ApiProperty({ description: 'Процент открытий (0..1)', example: 0.6 })
	openRate: number

	@ApiProperty({ description: 'Процент кликов (0..1)', example: 0.12 })
	clickRate: number

	@ApiProperty({
		description: 'Группа получателей',
		required: false,
		type: CampaignGroupRefDto,
		nullable: true
	})
	group?: CampaignGroupRefDto | null
}
