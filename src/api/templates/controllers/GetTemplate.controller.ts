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

import { TemplateDetailDto } from '../dtos'
import { GetTemplateUseCase } from '../usecase/GetTemplate.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class GetTemplateController {
	constructor(private readonly getTemplateUseCase: GetTemplateUseCase) {}

	@Get(':id')
	@ApiOperation({
		summary: 'Получение шаблона',
		description: 'Получение полных данных шаблона письма для редактирования'
	})
	@ApiResponse({
		status: 200,
		description: 'Данные шаблона получены успешно',
		type: TemplateDetailDto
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
	async getTemplate(
		@Param('id') templateId: string,
		@Authorized() user: User
	): Promise<TemplateDetailDto> {
		return this.getTemplateUseCase.execute(templateId, user.id)
	}
}
