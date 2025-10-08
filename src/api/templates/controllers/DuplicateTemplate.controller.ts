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

import { TemplateListItemDto } from '../dtos'
import { DuplicateTemplateUseCase } from '../usecase/DuplicateTemplate.usecase'

@ApiTags('Шаблоны / Шаблоны писем')
@Controller('templates')
export class DuplicateTemplateController {
	constructor(
		private readonly duplicateTemplateUseCase: DuplicateTemplateUseCase
	) {}

	@Post(':id/copy')
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: 'Дублирование шаблона',
		description:
			'Создание копии существующего шаблона с автоматическим копированием превью в S3. Копия создается с префиксом "Копия " в названии и становится приватной для текущего пользователя'
	})
	@ApiResponse({
		status: 201,
		description: 'Копия шаблона успешно создана',
		type: TemplateListItemDto,
		content: {
			'application/json': {
				example: {
					id: 'template_456',
					name: 'Копия Мой шаблон',
					isSystem: false,
					previewUrl:
						'https://s3.example.com/previews/templates/user123/template-456-preview.png',
					tags: [
						{ id: 'tag_1', name: 'Промо', slug: 'promo' },
						{ id: 'tag_2', name: 'Email', slug: 'email' }
					],
					isFavorite: false,
					createdAt: '2025-01-24T10:30:00Z',
					updatedAt: '2025-01-24T10:30:00Z'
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
	async duplicateTemplate(
		@Param('id') templateId: string,
		@Authorized() user: User
	): Promise<TemplateListItemDto> {
		return this.duplicateTemplateUseCase.execute(templateId, user.id)
	}
}
