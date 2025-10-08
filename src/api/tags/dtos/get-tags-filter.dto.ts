import { ApiProperty } from '@nestjs/swagger'
import { IsIn } from 'class-validator'

export class GetTagsFilterDto {
	@ApiProperty({
		example: 'blocks',
		description: 'Тип тегов для получения',
		enum: ['blocks', 'templates']
	})
	@IsIn(['blocks', 'templates'])
	type: 'blocks' | 'templates'
}
