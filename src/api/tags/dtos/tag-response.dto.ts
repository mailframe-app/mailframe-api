import { ApiProperty } from '@nestjs/swagger'

export class TagResponseDto {
	@ApiProperty({ description: 'Уникальный идентификатор тега' })
	id: string

	@ApiProperty({ description: 'Название тега' })
	name: string

	@ApiProperty({ description: 'Slug тега для использования в URL' })
	slug: string

	@ApiProperty({
		description: 'Количество использований в блоках или шаблонах'
	})
	usageCount: number

	@ApiProperty({ description: 'Тип тега' })
	type: 'template' | 'block'
}
