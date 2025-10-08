import { Body, Controller, HttpCode, HttpStatus, Patch } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { ReorderFieldsDto, ReorderFieldsResponseDto } from '../dtos'
import { ReorderFieldsUsecase } from '../usecase/ReorderFields/ReorderFields.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class ReorderFieldsController {
	constructor(private readonly reorderFieldsUsecase: ReorderFieldsUsecase) {}

	@Patch('reorder')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Изменение порядка полей контактов',
		description: `
**Назначение:** Изменяет порядок отображения полей в таблице контактов.

**Как это работает:**
1. Проверяет, что все переданные ID принадлежат пользователю и не удалены
2. Проверяет, что переданы все поля пользователя (не больше, не меньше)
3. Проверяет отсутствие дубликатов в списке ID
4. В транзакции обновляет sortOrder для каждого поля по новому порядку
5. Возвращает список полей с новыми значениями sortOrder

**Требования к запросу:**
- Массив должен содержать ID всех активных полей пользователя
- Количество полей должно точно совпадать с количеством активных полей
- Нельзя дублировать ID полей
- Нельзя указывать ID удаленных полей

**Важные особенности:**
- ✅ **Полная проверка:** Валидирует все ID полей перед обновлением
- ✅ **Атомарность:** Все изменения в транзакции
- ✅ **Сохранность данных:** Изменяется только порядок, не содержимое
- ⚠️ **Строгие требования:** Нужно передать ВСЕ поля пользователя

**Применение:** Настройка порядка колонок в таблице контактов по предпочтениям пользователя.
`
	})
	@ApiOkResponse({
		description: 'Порядок полей успешно изменен',
		type: ReorderFieldsResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Порядок 4 полей успешно обновлен',
					reorderedFields: [
						{
							id: 'field-name-uuid',
							name: 'ФИО',
							key: 'fullName',
							sortOrder: 0
						},
						{
							id: 'field-email-uuid',
							name: 'Email',
							key: 'email',
							sortOrder: 1
						}
					]
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				examples: {
					countMismatch: {
						summary: 'Неправильное количество полей',
						value: {
							message:
								'Количество полей не совпадает. Ожидается 4, получено 3',
							statusCode: 400
						}
					},
					duplicates: {
						summary: 'Дубликаты в списке',
						value: {
							message: 'Список полей содержит дубликаты',
							statusCode: 400
						}
					},
					emptyList: {
						summary: 'Пустой список',
						value: {
							message: 'Список полей не может быть пустым',
							statusCode: 400
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Поля не найдены',
		content: {
			'application/json': {
				example: {
					message:
						'Поля не найдены: field-nonexistent-1, field-nonexistent-2',
					statusCode: 404
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async reorderFields(
		@Body() reorderDto: ReorderFieldsDto,
		@Authorized() user: User
	): Promise<ReorderFieldsResponseDto> {
		return await this.reorderFieldsUsecase.execute(user.id, reorderDto)
	}
}
