import { Body, Controller, Param, Put } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { BlockResponseDto, UpdateBlockDto } from '../dtos'
import { UpdateBlockUseCase } from '../usecase/UpdateBlock.usecase'

@ApiTags('Шаблоны / Переиспользуемые Блоки')
@Controller('blocks')
export class UpdateBlockController {
	constructor(private readonly updateBlockUseCase: UpdateBlockUseCase) {}

	@Put(':id')
	@ApiOperation({
		summary: 'Обновление блока',
		description: `
**Назначение:** Обновляет название и теги существующего блока.

**Возможности:**
- Изменение названия блока
- Обновление списка тегов

**Ограничения:**
- Содержимое блока изменить нельзя
- Можно редактировать только свои блоки
- Системные блоки недоступны для редактирования
`
	})
	@ApiResponse({
		status: 200,
		description: 'Блок успешно обновлен.',
		type: BlockResponseDto
	})
	@ApiResponse({
		status: 403,
		description: 'Нет прав на редактирование блока',
		content: {
			'application/json': {
				example: {
					statusCode: 403,
					message: 'Вы не можете редактировать этот блок',
					error: 'Forbidden'
				}
			}
		}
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
	async updateBlock(
		@Param('id') blockId: string,
		@Body() dto: UpdateBlockDto,
		@Authorized() user: User
	): Promise<BlockResponseDto> {
		return this.updateBlockUseCase.execute(blockId, dto, user.id)
	}
}
