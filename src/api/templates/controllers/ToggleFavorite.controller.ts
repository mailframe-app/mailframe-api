import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { ToggleFavoriteUseCase } from '../usecase/ToggleFavorite.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class ToggleFavoriteController {
	constructor(
		private readonly toggleFavoriteUseCase: ToggleFavoriteUseCase
	) {}

	@Post(':id/favorite')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Переключение избранного',
		description:
			'Добавление шаблона в избранное или удаление из избранного (умное переключение)'
	})
	@ApiResponse({
		status: 200,
		description: 'Статус избранного успешно изменен',
		content: {
			'application/json': {
				example: { isFavorite: true }
			}
		}
	})
	@ApiResponse({
		status: 403,
		description: 'Нет доступа к шаблону',
		content: {
			'application/json': {
				example: {
					statusCode: 403,
					message: 'У вас нет доступа к этому шаблону',
					error: 'Forbidden'
				}
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Шаблон не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Шаблон не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async toggleFavorite(
		@Param('id') templateId: string,
		@Authorized() user: User
	): Promise<{ isFavorite: boolean }> {
		return this.toggleFavoriteUseCase.execute(templateId, user.id)
	}
}
