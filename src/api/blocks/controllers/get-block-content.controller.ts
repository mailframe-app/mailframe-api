import { Controller, Get, Param } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { BlockContentDto } from '../dtos/block-content.dto'
import { GetBlockContentUseCase } from '../usecase/GetBlockContent/GetBlockContent.usecase'

@ApiTags('Шаблоны / Переиспользуемые Блоки')
@Controller('blocks')
export class GetBlockContentController {
	constructor(
		private readonly getBlockContentUseCase: GetBlockContentUseCase
	) {}

	@Get(':id/content')
	@ApiOperation({
		summary: 'Получение содержимого блока',
		description: `
**Назначение:** Возвращает только содержимое блока для drag&drop на канвас.

**Использование:**
- При перетаскивании блока на канвас
- Для получения данных блока без лишней информации

**Доступ:**
- К своим пользовательским блокам
- К системным блокам

**Оптимизация:**
- Минимальный объем данных
- Быстрый ответ для UX
`
	})
	@ApiResponse({
		status: 200,
		description: 'Содержимое блока успешно получено.',
		type: BlockContentDto
	})
	@ApiResponse({
		status: 404,
		description: 'Блок не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Блок не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getBlockContent(
		@Param('id') blockId: string,
		@Authorized() user: User
	): Promise<BlockContentDto> {
		return this.getBlockContentUseCase.execute(blockId, user.id)
	}
}
