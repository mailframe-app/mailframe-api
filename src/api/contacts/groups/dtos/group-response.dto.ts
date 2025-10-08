import { ApiProperty } from '@nestjs/swagger'

export class GroupStatsDto {
	@ApiProperty({
		description: 'Количество контактов в группе',
		example: 42
	})
	contactsCount: number

	@ApiProperty({
		description: 'Дата последнего обновления группы',
		example: '2025-01-15T12:00:00Z'
	})
	lastUpdated: Date
}

export class GroupResponseDto {
	@ApiProperty({
		description: 'Уникальный идентификатор группы',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	id: string

	@ApiProperty({
		description: 'Название группы контактов',
		example: 'Клиенты'
	})
	name: string

	@ApiProperty({
		description: 'Описание группы контактов',
		example: 'Активные клиенты компании',
		required: false
	})
	description?: string

	@ApiProperty({
		description: 'Цвет группы в формате HEX',
		example: '#4A90E2',
		required: false
	})
	color?: string

	@ApiProperty({
		description: 'Дата создания группы',
		example: '2025-01-10T10:30:00Z'
	})
	createdAt: Date

	@ApiProperty({
		description: 'Дата последнего обновления группы',
		example: '2025-01-15T12:00:00Z'
	})
	updatedAt: Date

	@ApiProperty({
		description: 'Статистика группы'
	})
	stats: GroupStatsDto
}

export class GroupsResponseDto {
	@ApiProperty({
		description: 'Список групп',
		type: [GroupResponseDto]
	})
	items: GroupResponseDto[]

	@ApiProperty({
		description: 'Общее количество групп',
		example: 15
	})
	total: number
}
