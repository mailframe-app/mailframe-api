import {
	Body,
	Controller,
	Delete,
	HttpCode,
	HttpStatus,
	Param,
	Post
} from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { CreateTagDto, TagResponseDto } from '../dtos'
import { CreateTagUseCase } from '../usecase/CreateTag.usecase'
import { DeleteTagUseCase } from '../usecase/DeleteTag.usecase'

@ApiTags('Шаблоны / Теги')
@Controller('tags')
export class TagsManagementController {
	constructor(
		private readonly createTagUseCase: CreateTagUseCase,
		private readonly deleteTagUseCase: DeleteTagUseCase
	) {}

	@Post()
	@ApiOperation({
		summary: 'Создание нового тега',
		description: `
**Назначение:** Создает новый тег с автоматической генерацией уникального slug.

**Процесс:**
1. Проверка уникальности названия тега
2. Автоматическая генерация slug (транслитерация кириллицы)
3. Создание тега в системе

**Требования:**
- Уникальное название тега (в рамках пользователя)
- Длина названия от 1 до 50 символов
`
	})
	@ApiResponse({
		status: 201,
		description: 'Тег успешно создан.',
		type: TagResponseDto
	})
	@ApiResponse({
		status: 409,
		description: 'Тег с таким именем уже существует',
		content: {
			'application/json': {
				example: {
					statusCode: 409,
					message: 'Тег с таким именем уже существует',
					error: 'Conflict'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.BAD_REQUEST)
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createTag(
		@Body() dto: CreateTagDto,
		@Authorized() user: User
	): Promise<TagResponseDto> {
		return this.createTagUseCase.execute(dto, user.id)
	}

	@Delete(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Удаление тега',
		description: `
**Назначение:** Удаляет тег пользователя из системы.

**Важно:**
- Тег автоматически отвязывается от всех блоков и шаблонов
- Сами блоки и шаблоны остаются без изменений
- Можно удалять только свои теги

**Результат:**
- Тег полностью удаляется из системы
`
	})
	@ApiResponse({
		status: 200,
		description: 'Тег успешно удален.',
		schema: {
			properties: {
				success: { type: 'boolean', example: true }
			}
		}
	})
	@ApiResponse({
		status: 404,
		description: 'Тег не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Тег не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteTag(
		@Param('id') tagId: string,
		@Authorized() user: User
	): Promise<{ success: boolean }> {
		return this.deleteTagUseCase.execute(tagId, user.id)
	}
}
