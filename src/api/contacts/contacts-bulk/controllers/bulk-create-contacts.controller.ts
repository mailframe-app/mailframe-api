import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiExtraModels,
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

import {
	BulkCreateContactsDto,
	ContactDataDto,
	ContactsBulkOperationResponseDto
} from '../dtos'
import { BulkCreateContactsUsecase } from '../usecase/BulkCreateContacts.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(
	BulkCreateContactsDto,
	ContactsBulkOperationResponseDto,
	ContactDataDto
)
export class BulkCreateContactsController {
	constructor(
		private readonly bulkCreateContactsUsecase: BulkCreateContactsUsecase
	) {}

	@Post('create')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое создание контактов',
		description: `
**Назначение:** Создает множество контактов за один запрос с возможностью автоматического создания полей и групп.

**Примеры использования:**

1. **Простое создание списка контактов:**
\`\`\`javascript
const newContacts = {
  contacts: [
    { email: "user1@example.com" },
    { email: "user2@example.com" },
    { email: "user3@example.com" }
  ]
};

fetch('/api/contacts/bulk/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(newContacts)
})
\`\`\`

2. **Создание с кастомными полями:**
\`\`\`javascript
const contactsWithFields = {
  contacts: [
    {
      email: "ivan.ivanov@example.com",
      fields: [
        { fieldKey: "fullName", value: "Иван Иванов" },
        { fieldKey: "city", value: "Москва" },
        { fieldKey: "phone", value: "+7 (999) 123-45-67" }
      ]
    },
    {
      email: "petr.petrov@example.com",
      fields: [
        { fieldKey: "fullName", value: "Петр Петров" },
        { fieldKey: "company", value: "ООО Рога и Копыта" }
      ]
    }
  ]
};
\`\`\`

3. **Автоматическое создание новых полей:**
\`\`\`javascript
const contactsWithNewFields = {
  contacts: [
    {
      email: "manager@company.com",
      fields: [
        { fieldKey: "position", value: "Менеджер" },
        { fieldKey: "department", value: "Продажи" },
        { fieldKey: "level", value: "Senior" } // Поле будет создано автоматически
      ]
    }
  ],
  createNewFields: true
};
\`\`\`

4. **Создание с новой группой:**
\`\`\`javascript
const contactsWithNewGroup = {
  contacts: [
    { email: "attendee1@event.com" },
    { email: "attendee2@event.com" }
  ],
  createNewGroup: {
    name: "Участники вебинара 20.07.2024",
    description: "Контакты с маркетингового вебинара",
    color: "#4CAF50"
  }
};
\`\`\`

5. **Добавление в существующую группу:**
\`\`\`javascript
const contactsToExistingGroup = {
  contacts: [
    { email: "newclient@business.com" }
  ],
  groupId: "existing-group-uuid-here"
};
\`\`\`

6. **Массовое создание с автоматическими полями:**
\`\`\`javascript
const massiveImport = {
  contacts: [
    {
      email: "client1@company.com",
      fields: [
        { fieldKey: "fullName", value: "Алексей Петров" },
        { fieldKey: "company", value: "ИП Петров" },
        { fieldKey: "source", value: "Холодные звонки" },
        { fieldKey: "status", value: "Новый лид" }
      ]
    },
    {
      email: "client2@business.ru",
      fields: [
        { fieldKey: "fullName", value: "Мария Сидорова" },
        { fieldKey: "company", value: "ООО Успех" },
        { fieldKey: "source", value: "Реферал" },
        { fieldKey: "priority", value: "Высокий" } // Новое поле
      ]
    }
  ],
  createNewFields: true, // Создаст поле "priority" автоматически
  createNewGroup: {
    name: "Лиды январь 2024",
    description: "Квалифицированные лиды за январь",
    color: "#2196F3"
  }
};

fetch('/api/contacts/bulk/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(massiveImport)
})
\`\`\`

**Важные особенности:**
- ✅ **Валидация уникальности:** Дублирующиеся email (существующие или внутри запроса) будут отклонены
- ✅ **Атомарность:** Вся операция выполняется в транзакции
- ✅ **Гибкое создание полей:** Можно использовать существующие поля или создавать новые
- ⚠️ **Ограничения групп:** Нельзя одновременно указать \`groupId\` и \`createNewGroup\`
- ⚠️ **Несуществующие поля:** Без флага \`createNewFields: true\` несуществующие поля игнорируются

**Структура ответа:**
\`\`\`javascript
{
  "success": true,
  "processed": 8,     // Успешно созданных контактов
  "failed": 2,        // Контактов с ошибками
  "errors": [         // Список ошибок (если есть)
    "Контакт с email 'duplicate@example.com' уже существует"
  ]
}
\`\`\`

**Применение:** Создание списков рассылки, массовое добавление участников мероприятий, импорт готовых данных.
`
	})
	@ApiBody({
		type: BulkCreateContactsDto,
		description:
			'Данные для массового создания контактов с опциональными параметрами для создания полей и групп.',
		examples: {
			simple: {
				summary: 'Простое создание',
				description: 'Создание контактов только с email адресами.',
				value: {
					contacts: [
						{ email: 'test1@example.com' },
						{ email: 'test2@example.com' }
					]
				}
			},
			withFields: {
				summary: 'С кастомными полями',
				description: 'Создание контактов с дополнительными полями.',
				value: {
					contacts: [
						{
							email: 'ivan.ivanov@example.com',
							fields: [
								{ fieldKey: 'fullName', value: 'Иван Иванов' },
								{ fieldKey: 'city', value: 'Москва' }
							]
						}
					],
					createNewFields: true
				}
			},
			withNewGroup: {
				summary: 'С созданием новой группы',
				description: 'Создание контактов и новой группы для них.',
				value: {
					contacts: [
						{ email: 'user1@example.com' },
						{ email: 'user2@example.com' }
					],
					createNewGroup: {
						name: 'Новая группа',
						description: 'Описание группы',
						color: '#4CAF50'
					}
				}
			}
		}
	})
	@ApiOkResponse({
		description: 'Контакты успешно созданы',
		schema: {
			type: 'object',
			properties: {
				success: { type: 'boolean', example: true },
				processed: { type: 'number', example: 10 },
				failed: { type: 'number', example: 0 },
				errors: { type: 'array', items: { type: 'string' } }
			}
		},
		type: ContactsBulkOperationResponseDto
	})
	@ApiNotFoundResponse({
		description: 'Контакты не найдены',
		schema: {
			type: 'object',
			properties: {
				success: { type: 'boolean', example: false },
				processed: { type: 'number', example: 0 },
				failed: { type: 'number', example: 0 },
				errors: { type: 'array', items: { type: 'string' } }
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				examples: {
					'Конфликт групп': {
						summary: 'Указаны и groupId и createNewGroup',
						value: {
							statusCode: 400,
							message:
								'Нельзя одновременно указывать существующую и новую группу.',
							error: 'Bad Request'
						}
					},
					'Некорректные данные': {
						summary: 'Ошибки валидации полей',
						value: {
							statusCode: 400,
							message: [
								'Почта некорректна',
								'groupId должен быть UUID'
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
	async bulkCreate(
		@Body() dto: BulkCreateContactsDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkCreateContactsUsecase.execute(user.id, dto)
	}
}
