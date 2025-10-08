import { Body, Controller, Param, Patch } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiExtraModels,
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

import { UpdateContactDto, UpdateContactResponseDto } from '../dtos'
import { UpdateContactUsecase } from '../usecase/UpdateContact/UpdateContact.usecase'

@ApiTags('Контакты / Базовые действия')
@Controller('contacts')
@ApiExtraModels(UpdateContactResponseDto)
export class UpdateContactController {
	constructor(private readonly updateContactUsecase: UpdateContactUsecase) {}

	@Patch(':id')
	@ApiOperation({
		summary: 'Обновление контакта',
		description: `
**Назначение:** Обновляет данные существующего контакта. Поддерживает частичное обновление - можно изменить только нужные поля.

**Примеры использования:**

1. **Изменить только email:**
\`\`\`javascript
const updateData = {
  "email": "new.email@example.com"
};

fetch('/api/contacts/cuid_1234567890abcdef', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(updateData)
})
\`\`\`

2. **Изменить статус контакта:**
\`\`\`javascript
const updateData = {
  "status": "UNSUBSCRIBED"
};

fetch('/api/contacts/cuid_1234567890abcdef', {
  method: 'PATCH',
  body: JSON.stringify(updateData)
})
\`\`\`

3. **Обновить кастомные поля:**
\`\`\`javascript
const updateData = {
  "fields": [
    { "fieldKey": "fullName", "value": "Иван Петров" },
    { "fieldKey": "city", "value": "Санкт-Петербург" },
    { "fieldKey": "phone", "value": "+7 (999) 888-77-66" }
  ]
};

fetch('/api/contacts/cuid_1234567890abcdef', {
  method: 'PATCH',
  body: JSON.stringify(updateData)
})
\`\`\`

4. **Полностью заменить группы контакта:**
\`\`\`javascript
const updateData = {
  "groupIds": ["new-group-uuid-1", "new-group-uuid-2"]
  // Старые группы будут удалены, контакт добавится только в указанные
};

fetch('/api/contacts/cuid_1234567890abcdef', {
  method: 'PATCH',
  body: JSON.stringify(updateData)
})
\`\`\`

5. **Удалить контакт из всех групп:**
\`\`\`javascript
const updateData = {
  "groupIds": [] // Пустой массив удалит контакт из всех групп
};
\`\`\`

6. **Комплексное обновление:**
\`\`\`javascript
const updateData = {
  "email": "updated.email@example.com",
  "status": "SUBSCRIBED",
  "fields": [
    { "fieldKey": "fullName", "value": "Обновленное ФИО" },
    { "fieldKey": "city", "value": "Новосибирск" }
  ],
  "groupIds": ["vip-group-uuid", "newsletter-group-uuid"]
};

fetch('/api/contacts/cuid_1234567890abcdef', {
  method: 'PATCH',
  body: JSON.stringify(updateData)
})
\`\`\`

**Важные особенности:**
- ⚠️ **Поля не переданы = поля не изменяются** (частичное обновление)
- ⚠️ **groupIds полностью заменяет** список групп контакта
- ⚠️ **fields обновляет только** указанные поля, остальные остаются без изменений
- ✅ Email проверяется на уникальность среди активных контактов
- ✅ Несуществующие группы и поля игнорируются

**Обработка ошибок:**
- **404 Not Found** - Контакт с указанным ID не найден
- **409 Conflict** - Email уже занят другим активным контактом
- **400 Bad Request** - Некорректный формат данных или email

**Результат:** Возвращает полную обновленную информацию о контакте.
`
	})
	@ApiParam({
		name: 'id',
		description: 'Уникальный идентификатор контакта',
		type: String,
		example: 'cuid_1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Контакт успешно обновлен',
		type: UpdateContactResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Контакт успешно обновлен',
					contact: {
						id: 'cuid_1234567890abcdef',
						email: 'updated.email@example.com',
						status: 'SUBSCRIBED',
						engagementScore: 120,
						lastActivityAt: '2024-06-15T14:30:00.000Z',
						createdAt: '2024-06-15T10:30:45.123Z',
						updatedAt: '2024-06-15T15:45:30.789Z',
						fields: [
							{
								fieldKey: 'email',
								fieldName: 'Email',
								fieldType: 'EMAIL',
								value: 'updated.email@example.com'
							},
							{
								fieldKey: 'fullName',
								fieldName: 'ФИО',
								fieldType: 'TEXT',
								value: 'Обновленное ФИО'
							},
							{
								fieldKey: 'city',
								fieldName: 'Город',
								fieldType: 'TEXT',
								value: 'Новосибирск'
							}
						],
						groups: [
							{
								id: 'vip-group-uuid',
								name: 'VIP Клиенты',
								color: '#FF5733'
							},
							{
								id: 'newsletter-group-uuid',
								name: 'Подписчики рассылки',
								color: '#33FF57'
							}
						]
					}
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				examples: {
					'Дублирующий email': {
						summary: 'Email уже занят другим контактом',
						value: {
							statusCode: 409,
							message:
								'Активный контакт с таким email уже существует',
							error: 'Conflict'
						}
					},
					'Некорректный email': {
						summary: 'Неправильный формат email',
						value: {
							statusCode: 400,
							message: 'Некорректный email адрес: invalid',
							error: 'Bad Request'
						}
					},
					'Ошибка валидации полей': {
						summary: 'Некорректные данные в запросе',
						value: {
							statusCode: 400,
							message: [
								'Почта некорректна',
								'Статус некорректен',
								'Каждое значение в groupIds должно быть UUID'
							],
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Контакт не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Контакт не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async updateContact(
		@Param('id') contactId: string,
		@Body() updateContactDto: UpdateContactDto,
		@Authorized() user: User
	): Promise<UpdateContactResponseDto> {
		return await this.updateContactUsecase.execute(
			user.id,
			contactId,
			updateContactDto
		)
	}
}
