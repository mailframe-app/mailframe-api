import { Body, Controller, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiCreatedResponse,
	ApiExtraModels,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { CreateContactDto, CreateContactResponseDto } from '../dtos'
import { CreateContactUsecase } from '../usecase/CreateContact/CreateContact.usecase'

@ApiTags('Контакты / Базовые действия')
@Controller('contacts')
@ApiExtraModels(CreateContactResponseDto)
export class CreateContactController {
	constructor(private readonly createContactUsecase: CreateContactUsecase) {}

	@Post()
	@ApiOperation({
		summary: 'Создание нового контакта',
		description: `
**Назначение:** Создает новый контакт в системе с возможностью указания статуса, кастомных полей и автоматического добавления в группы.

**Как использовать:**

1. **Минимальный контакт (только email):**
\`\`\`javascript
const newContact = {
  "email": "ivan.ivanov@example.com"
}
\`\`\`

2. **Контакт с дополнительными полями:**
\`\`\`javascript
const newContact = {
  "email": "ivan.ivanov@example.com",
  "status": "SUBSCRIBED",
  "fields": [
    { "fieldKey": "fullName", "value": "Иван Иванов" },
    { "fieldKey": "city", "value": "Москва" },
    { "fieldKey": "phone", "value": "+7 (999) 123-45-67" }
  ],
  "groupIds": ["uuid-group-1", "uuid-group-2"]
}
\`\`\`

3. **Получение списка доступных полей (перед созданием):**
   - Сначала вызовите \`GET /contacts/fields\` для получения списка кастомных полей
   - Используйте \`key\` поля как \`fieldKey\` в запросе

**Валидация для фронтенда:**
- ✅ Email обязателен и должен быть корректным
- ✅ Status может быть: ACTIVE, SUBSCRIBED, UNSUBSCRIBED, BOUNCED
- ✅ GroupIds должны быть валидными UUID существующих групп
- ✅ FieldKey должен соответствовать существующим полям пользователя
- ⚠️ Несуществующие поля и группы будут проигнорированы

**Обработка ошибок:**
- **409 Conflict** - Email уже существует у активного контакта
- **400 Bad Request** - Некорректный формат email или данных
- **401 Unauthorized** - Неавторизованный пользователь

**Результат:** Возвращает полную информацию о созданном контакте, включая все поля и группы.
`
	})
	@ApiCreatedResponse({
		description: 'Контакт успешно создан',
		type: CreateContactResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Контакт успешно создан',
					contact: {
						id: 'cuid_1234567890abcdef',
						email: 'ivan.ivanov@example.com',
						status: 'SUBSCRIBED',
						engagementScore: 0,
						lastActivityAt: null,
						createdAt: '2024-06-15T10:30:45.123Z',
						updatedAt: '2024-06-15T10:30:45.123Z',
						fields: [
							{
								fieldKey: 'email',
								fieldName: 'Email',
								fieldType: 'EMAIL',
								value: 'ivan.ivanov@example.com'
							},
							{
								fieldKey: 'fullName',
								fieldName: 'ФИО',
								fieldType: 'TEXT',
								value: 'Иван Иванов'
							},
							{
								fieldKey: 'city',
								fieldName: 'Город',
								fieldType: 'TEXT',
								value: 'Москва'
							}
						],
						groups: [
							{
								id: 'uuid-group-1',
								name: 'VIP Клиенты',
								color: '#FF5733'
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
						summary: 'Email уже существует',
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
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createContact(
		@Body() createContactDto: CreateContactDto,
		@Authorized() user: User
	): Promise<CreateContactResponseDto> {
		return await this.createContactUsecase.execute(
			user.id,
			createContactDto
		)
	}
}
