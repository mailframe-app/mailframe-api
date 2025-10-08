import { ApiProperty } from '@nestjs/swagger'

import { TemplateListItemDto } from './template-list-item.dto'

export class GetTemplatesResponseDto {
	@ApiProperty({
		type: [TemplateListItemDto],
		description: 'Избранные шаблоны (отображаются вверху списка)'
	})
	favoriteTemplates: TemplateListItemDto[]

	@ApiProperty({
		type: [TemplateListItemDto],
		description:
			'Остальные шаблоны (пользовательские или системные в зависимости от tab)'
	})
	templates: TemplateListItemDto[]
}
