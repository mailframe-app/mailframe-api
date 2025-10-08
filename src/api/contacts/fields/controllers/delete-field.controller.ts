import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
	ApiForbiddenResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { DeleteFieldResponseDto } from '../dtos'
import { DeleteCustomFieldUsecase } from '../usecase/DeleteCustomField/DeleteCustomField.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class DeleteFieldController {
	constructor(
		private readonly deleteCustomFieldUsecase: DeleteCustomFieldUsecase
	) {}

	@Delete(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Мягкое удаление поля контакта',
		description: `
**Назначение:** Выполняет мягкое удаление поля контакта (поле скрывается, данные сохраняются).

**Как это работает:**
1. Находит поле по ID и проверяет принадлежность пользователю (isDeleted: false)
2. Проверяет, что поле не системное (системные поля удалить нельзя)
3. В транзакции выполняет мягкое удаление и пересчет sortOrder

**Важные особенности:**
- ✅ **Мягкое удаление:** Данные сохраняются, можно восстановить
- ✅ **Автоматическая перенумерация:** sortOrder остальных полей пересчитывается
- ✅ **Защита системных полей:** Email, ФИО и другие системные поля удалить нельзя
- ⚠️ **Проверка принадлежности:** Можно удалять только свои поля

**Применение:** Временное отключение неиспользуемых полей без потери данных.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID поля для удаления',
		example: 'clx1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Поле успешно удалено',
		type: DeleteFieldResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Поле "Статус клиента" успешно удалено',
					deletedFieldId: 'field-uuid-123'
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Попытка удалить системное поле',
		content: {
			'application/json': {
				example: {
					message: "Нельзя удалить системное поле 'email'",
					statusCode: 403
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Поле не найдено',
		content: {
			'application/json': {
				example: {
					message: "Поле с ID 'nonexistent-field-id' не найдено",
					statusCode: 404
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteField(
		@Param('id') fieldId: string,
		@Authorized() user: User
	): Promise<DeleteFieldResponseDto> {
		return await this.deleteCustomFieldUsecase.execute(user.id, fieldId)
	}
}
