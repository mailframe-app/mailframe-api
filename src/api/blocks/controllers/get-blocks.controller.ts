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

import { GetBlocksFilterDto, GetBlocksResponseDto } from '../dtos'
import { GetBlocksUseCase } from '../usecase/GetBlocks.usecase'

@ApiTags('Шаблоны / Переиспользуемые Блоки')
@Controller('blocks')
export class GetBlocksController {
	constructor(private readonly getBlocksUseCase: GetBlocksUseCase) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка блоков',
		description: `
**Назначение:** Возвращает списки блоков сгруппированные для удобства.

**Группировка:**
- **favoriteBlocks** - избранные блоки (и пользовательские, и системные)
- **userBlocks** - остальные пользовательские блоки  
- **systemBlocks** - остальные системные блоки

**Особенности:**
- Содержимое блоков (content) НЕ включается для производительности
- Для получения content используйте GET /blocks/:id/content
- Включена статистика по количеству блоков

**Возможности:**
- Фильтрация по тегам
- Показ только избранных блоков
- Поиск по названию и тегам
- Сортировка по дате или названию

`
	})
	@ApiResponse({
		status: 200,
		description: 'Списки блоков успешно получены.',
		type: GetBlocksResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getBlocks(
		@Query() filters: GetBlocksFilterDto,
		@Authorized() user: User
	): Promise<GetBlocksResponseDto> {
		return this.getBlocksUseCase.execute(user.id, filters)
	}
}
