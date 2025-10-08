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

import { GetTemplatesQueryDto, GetTemplatesResponseDto } from '../dtos'
import { GetTemplatesUseCase } from '../usecase/GetTemplates.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class GetTemplatesController {
	constructor(private readonly getTemplatesUseCase: GetTemplatesUseCase) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка шаблонов',
		description: `
**Назначение:** Возвращает списки шаблонов сгруппированные для удобства.

**Группировка:**
- **favoriteTemplates** - избранные шаблоны (отображаются вверху)
- **templates** - остальные шаблоны (пользовательские или системные в зависимости от tab)

**Вкладки:**
- **my** - пользовательские шаблоны (по умолчанию)
- **library** - системные шаблоны из библиотеки

**Особенности:**
- Содержимое шаблонов (editorState, bodyHtml) НЕ включается для производительности
- Для получения полного шаблона используйте GET /templates/:id
- Включены превью изображения шаблонов

**Возможности:**
- Переключение между вкладками (мои/библиотека)
- Фильтрация по тегам
- Поиск по названию шаблона
- Сортировка по дате создания, обновления или названию

`
	})
	@ApiResponse({
		status: 200,
		description: 'Списки шаблонов успешно получены.',
		type: GetTemplatesResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getTemplates(
		@Query() query: GetTemplatesQueryDto,
		@Authorized() user: User
	): Promise<GetTemplatesResponseDto> {
		return this.getTemplatesUseCase.execute(user.id, query)
	}
}
