import { ApiProperty } from '@nestjs/swagger'

export class BlockContentDto {
	@ApiProperty({ description: 'Уникальный идентификатор блока' })
	id: string

	@ApiProperty({
		description: 'Содержимое блока в формате JSON',
		example: { time: 1635337549849, blocks: [] }
	})
	content: object
}
