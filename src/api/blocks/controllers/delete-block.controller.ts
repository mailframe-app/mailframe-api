import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { DeleteBlockUseCase } from '../usecase/DeleteBlock.usecase'

@ApiTags('Шаблоны / Переиспользуемые Блоки')
@Controller('blocks')
export class DeleteBlockController {
	constructor(private readonly deleteBlockUseCase: DeleteBlockUseCase) {}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удаление блока',
		description: `
**Назначение:** Удаляет блок пользователя из системы.

**Ограничения:**
- Можно удалять только свои блоки
- Системные блоки удалить нельзя

**Результат:**
- Блок полностью удаляется из системы
- Все связанные данные (превью, теги) также удаляются
`
	})
	@ApiResponse({
		status: 204,
		description: 'Блок успешно удален.'
	})
	@ApiResponse({
		status: 404,
		description: 'Блок не найден или нет прав на удаление',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message:
						'Блок для удаления не найден или у вас нет прав на его удаление',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteBlock(
		@Param('id') blockId: string,
		@Authorized() user: User
	): Promise<void> {
		await this.deleteBlockUseCase.execute(blockId, user.id)
	}
}
