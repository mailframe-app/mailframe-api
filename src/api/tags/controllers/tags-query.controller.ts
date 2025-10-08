import { Controller, Get, Query } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetTagsFilterDto, TagResponseDto } from '../dtos'
import { GetTagsUseCase } from '../usecase/GetTags.usecase'

@ApiTags('Шаблоны / Теги')
@Controller('tags')
export class TagsQueryController {
	constructor(private readonly getTagsUseCase: GetTagsUseCase) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка тегов',
		description: `
**Назначение:** Возвращает список тегов пользователя с количеством использований.

**Фильтрация:**
- По типу: блоки или шаблоны
- Возвращаются все теги указанного типа, включая неиспользуемые

**Результат:**
- Список отсортирован по названию
- Каждый тег содержит количество использований
`
	})
	@ApiResponse({
		status: 200,
		description: 'Список тегов получен успешно.',
		type: [TagResponseDto]
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getTags(
		@Query() filters: GetTagsFilterDto,
		@Authorized() user: User
	): Promise<TagResponseDto[]> {
		return this.getTagsUseCase.execute(filters, user.id)
	}
}
