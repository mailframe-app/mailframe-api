import { Controller, HttpCode, HttpStatus, Param, Put } from '@nestjs/common'
import {
	ApiConflictResponse,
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

import { RestoreFieldResponseDto } from '../dtos'
import { RestoreFieldUsecase } from '../usecase/RestoreField/RestoreField.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class RestoreFieldController {
	constructor(private readonly restoreFieldUsecase: RestoreFieldUsecase) {}

	@Put('restore/:id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Восстановление удаленного поля',
		description: `
**Назначение:** Восстанавливает мягко удаленное поле контакта.

**Как это работает:**
1. Находит удаленное поле (isDeleted: true) и проверяет принадлежность пользователю
2. Проверяет отсутствие конфликтов по ключу поля среди активных полей
3. В транзакции:
   - Получает максимальный sortOrder среди активных полей
   - Восстанавливает поле: isDeleted: false, deletedAt: null, isVisible: true
   - Устанавливает sortOrder в конец списка (после всех активных полей)

**Важные особенности:**
- ✅ **Проверка конфликтов:** Автоматически проверяет уникальность ключа поля
- ✅ **Позиционирование:** Восстановленное поле помещается в конец списка
- ✅ **Полное восстановление:** Поле становится активным и видимым
- ✅ **Сохранение данных:** Все данные контактов в этом поле сохраняются
- ⚠️ **Только удаленные поля:** Можно восстановить только мягко удаленные поля
- ⚠️ **Конфликт ключей:** Если ключ уже занят активным полем - восстановление невозможно

**Применение:** Возврат случайно удаленных полей, восстановление архивных данных.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID удаленного поля для восстановления',
		example: 'clx1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Поле успешно восстановлено',
		type: RestoreFieldResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Поле "Статус клиента" успешно восстановлено',
					field: {
						id: 'field-uuid-123',
						name: 'Статус клиента',
						key: 'clientStatus',
						fieldType: 'SELECT',
						isRequired: false,
						isVisible: true,
						sortOrder: 6,
						columnWidth: 150,
						isSystem: false,
						fieldMetadata: {
							options: [{ value: 'lead', label: 'Лид' }]
						}
					}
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
	@ApiConflictResponse({
		description: 'Ключ поля уже используется активным полем',
		content: {
			'application/json': {
				example: {
					message:
						"Поле с ключом 'clientStatus' уже существует среди активных полей",
					statusCode: 409
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async restoreField(
		@Param('id') fieldId: string,
		@Authorized() user: User
	): Promise<RestoreFieldResponseDto> {
		return await this.restoreFieldUsecase.execute(user.id, fieldId)
	}
}
