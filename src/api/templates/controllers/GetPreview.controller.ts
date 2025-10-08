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

import { TemplatePreviewDto } from '../dtos'
import { GetPreviewUseCase } from '../usecase/GetPreview.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class GetPreviewController {
	constructor(private readonly getPreviewUseCase: GetPreviewUseCase) {}

	@Get(':id/preview')
	@ApiOperation({
		summary: 'Предпросмотр шаблона',
		description:
			'Получение данных для быстрого предпросмотра шаблона в модальном окне. Возвращает основную информацию, превью изображение и статус избранного для отображения в UI'
	})
	@ApiResponse({
		status: 200,
		description: 'Данные предпросмотра получены успешно',
		type: TemplatePreviewDto,
		content: {
			'application/json': {
				example: {
					id: 'template_123',
					name: 'Мой шаблон письма',
					previewUrl:
						'https://s3.example.com/previews/templates/user123/template-123-preview.png',
					isSystem: false,
					isFavorite: true,
					tags: [
						{ id: 'tag_1', name: 'Промо', slug: 'promo' },
						{ id: 'tag_2', name: 'Email', slug: 'email' }
					],
					createdAt: '2025-01-24T10:00:00Z',
					updatedAt: '2025-01-24T10:15:00Z'
				}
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
	async getPreview(
		@Param('id') templateId: string,
		@Authorized() user: User
	): Promise<TemplatePreviewDto> {
		return this.getPreviewUseCase.execute(templateId, user.id)
	}
}
