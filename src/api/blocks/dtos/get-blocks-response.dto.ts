import { ApiProperty } from '@nestjs/swagger'

import { BlockListItemDto } from './block-list-item.dto'

class BlocksStatsDto {
	@ApiProperty({ description: 'Общее количество пользовательских блоков' })
	totalUserBlocks: number

	@ApiProperty({ description: 'Общее количество системных блоков' })
	totalSystemBlocks: number

	@ApiProperty({ description: 'Общее количество избранных блоков' })
	totalFavorites: number
}

export class GetBlocksResponseDto {
	@ApiProperty({
		type: [BlockListItemDto],
		description: 'Избранные блоки (и пользовательские, и системные)'
	})
	favoriteBlocks: BlockListItemDto[]

	@ApiProperty({
		type: [BlockListItemDto],
		description: 'Остальные пользовательские блоки (не избранные)'
	})
	userBlocks: BlockListItemDto[]

	@ApiProperty({
		type: [BlockListItemDto],
		description: 'Остальные системные блоки (не избранные)'
	})
	systemBlocks: BlockListItemDto[]

	@ApiProperty({
		description: 'Статистика блоков',
		type: BlocksStatsDto
	})
	stats: BlocksStatsDto
}
