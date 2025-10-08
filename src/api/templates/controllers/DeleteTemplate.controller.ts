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

import { DeleteTemplateUseCase } from '../usecase/DeleteTemplate.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class DeleteTemplateController {
	constructor(
		private readonly deleteTemplateUseCase: DeleteTemplateUseCase
	) {}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удаление шаблона',
		description:
			'Безопасное удаление шаблона письма с очисткой всех связанных данных'
	})
	@ApiResponse({
		status: 204,
		description: 'Шаблон успешно удален'
	})
	@ApiResponse({
		status: 403,
		description: 'Нет прав на удаление шаблона',
		content: {
			'application/json': {
				example: {
					statusCode: 403,
					message: 'Вы не можете удалить этот шаблон',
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
	async deleteTemplate(
		@Param('id') templateId: string,
		@Authorized() user: User
	): Promise<void> {
		await this.deleteTemplateUseCase.execute(templateId, user.id)
	}
}
