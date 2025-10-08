import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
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

import { PermanentDeleteFieldResponseDto } from '../dtos'
import { PermanentDeleteFieldUsecase } from '../usecase/PermanentDeleteField/PermanentDeleteField.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class PermanentDeleteFieldController {
	constructor(
		private readonly permanentDeleteFieldUsecase: PermanentDeleteFieldUsecase
	) {}

	@Post('permanent-delete/:id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Физическое удаление поля контакта',
		description: `
**Назначение:** Выполняет физическое (окончательное) удаление мягко удаленного поля.

**Как это работает:**
1. Находит поле с isDeleted: true и проверяет принадлежность пользователю
2. Дополнительно проверяет, что поле не системное (защита)
3. В транзакции:
   - Подсчитывает количество данных для удаления
   - Удаляет все значения поля у всех контактов (ContactField записи)
   - Физически удаляет определение поля из базы
4. Возвращает статистику удаления

**Важные особенности:**
- ⚠️ **НЕОБРАТИМАЯ операция:** Восстановить поле и данные невозможно
- ✅ **Только для удаленных полей:** Работает только с полями isDeleted: true
- ✅ **Защита системных полей:** Дополнительная проверка isSystem: false
- ✅ **Атомарность:** Все операции в транзакции - либо все удаляется, либо ничего
- ✅ **Статистика:** Возвращает количество удаленных записей данных
- ⚠️ **Очистка данных:** Удаляет ВСЕ значения поля у всех контактов пользователя

**Применение:** Окончательная очистка неиспользуемых полей, освобождение места в базе данных.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID удаленного поля для физического удаления',
		example: 'clx1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Поле окончательно удалено',
		type: PermanentDeleteFieldResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message:
						"Поле 'Статус клиента' окончательно удалено из системы",
					deletedFieldId: 'field-uuid-123',
					deletedDataCount: 42
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Попытка удалить системное поле',
		content: {
			'application/json': {
				example: {
					message: "Нельзя физически удалить системное поле 'email'",
					statusCode: 403
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Удаленное поле не найдено',
		content: {
			'application/json': {
				example: {
					message: 'Удаленное поле не найдено',
					statusCode: 404
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async permanentDeleteField(
		@Param('id') fieldId: string,
		@Authorized() user: User
	): Promise<PermanentDeleteFieldResponseDto> {
		return await this.permanentDeleteFieldUsecase.execute(user.id, fieldId)
	}
}
