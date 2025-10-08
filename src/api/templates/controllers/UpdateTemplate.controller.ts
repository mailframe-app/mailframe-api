import { Body, Controller, Param, Patch } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { TemplateListItemDto, UpdateTemplateDto } from '../dtos'
import { UpdateTemplateUseCase } from '../usecase/UpdateTemplate.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class UpdateTemplateController {
	constructor(
		private readonly updateTemplateUseCase: UpdateTemplateUseCase
	) {}

	@Patch(':id')
	@ApiOperation({
		summary: 'Обновление шаблона',
		description:
			'Частичное обновление шаблона письма с автоматическим обновлением превью'
	})
	@ApiResponse({
		status: 200,
		description: 'Шаблон успешно обновлен',
		type: TemplateListItemDto
	})
	@ApiResponse({
		status: 403,
		description: 'Нет прав на редактирование шаблона',
		content: {
			'application/json': {
				example: {
					statusCode: 403,
					message: 'Вы не можете редактировать этот шаблон',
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
	async updateTemplate(
		@Param('id') templateId: string,
		@Body() dto: UpdateTemplateDto,
		@Authorized() user: User
	): Promise<TemplateListItemDto> {
		return this.updateTemplateUseCase.execute(templateId, dto, user.id)
	}
}
