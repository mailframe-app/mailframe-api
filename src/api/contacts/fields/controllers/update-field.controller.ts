import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Patch
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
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

import { UpdateFieldDto, UpdateFieldResponseDto } from '../dtos'
import { UpdateFieldDefinitionUsecase } from '../usecase/UpdateFieldDefinition/UpdateFieldDefinition.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class UpdateFieldController {
	constructor(
		private readonly updateFieldDefinitionUsecase: UpdateFieldDefinitionUsecase
	) {}

	@Patch(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Обновление поля контакта',
		description: `
**Назначение:** Обновляет существующее поле контакта с учетом ограничений для системных полей.

**Как это работает:**
1. Проверяет существование поля и принадлежность пользователю (isDeleted: false)
2. Для системных полей запрещает изменение key и fieldType
3. При изменении ключа проверяет уникальность среди активных полей
4. Обновляет указанные поля с автоматической обрезкой пробелов

**Ограничения:**
- **Системные поля:** нельзя изменить key и fieldType
- **Пользовательские поля:** можно изменить всё
- **Уникальность ключа:** новый ключ должен быть уникальным

**Важные особенности:**
- ✅ **Частичное обновление:** можно обновить только нужные поля
- ✅ **Защита системных полей:** key и fieldType системных полей защищены
- ✅ **Валидация уникальности:** проверяет уникальность нового ключа
- ✅ **Автоматическая обрезка:** name и key обрезаются от пробелов
- ⚠️ **Проверка принадлежности:** можно обновлять только свои поля

**Применение:** Изменение настроек полей, обновление опций SELECT полей, переименование.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID поля для обновления',
		example: 'clx1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Поле успешно обновлено',
		type: UpdateFieldResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Поле успешно обновлено',
					field: {
						id: 'field-uuid-789',
						name: 'Приоритет клиента',
						key: 'priority',
						fieldType: 'SELECT',
						isRequired: false,
						isVisible: true,
						sortOrder: 5,
						columnWidth: 150,
						isSystem: false,
						fieldMetadata: {
							options: [
								{ value: 'high', label: 'Высокий приоритет' },
								{ value: 'medium', label: 'Средний приоритет' }
							]
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Попытка изменить защищенные свойства системного поля',
		content: {
			'application/json': {
				example: {
					message: "Нельзя изменить ключ системного поля 'email'",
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
	@ApiConflictResponse({
		description: 'Поле с таким ключом уже существует',
		content: {
			'application/json': {
				example: {
					message: "Поле с ключом 'email' уже существует",
					statusCode: 409
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Попытка изменить ключ или тип системного поля',
		content: {
			'application/json': {
				example: {
					message: 'Нельзя изменять ключ или тип системного поля',
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async updateField(
		@Param('id') fieldId: string,
		@Body() updateFieldDto: UpdateFieldDto,
		@Authorized() user: User
	): Promise<UpdateFieldResponseDto> {
		return await this.updateFieldDefinitionUsecase.execute(
			user.id,
			fieldId,
			updateFieldDto
		)
	}
}
