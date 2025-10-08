import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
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

import { BulkUpdateGroupsDto, ContactsBulkOperationResponseDto } from '../dtos'
import { BulkAddToGroupsUsecase } from '../usecase/BulkAddToGroups.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(ContactsBulkOperationResponseDto)
export class BulkAddToGroupsController {
	constructor(
		private readonly bulkAddToGroupsUsecase: BulkAddToGroupsUsecase
	) {}

	@Post('add-to-groups')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое добавление контактов в группы',
		description: `
**Назначение:** Добавляет выбранные контакты в одну или несколько групп одновременно.

**Примеры использования:**

1. **Добавление контактов в одну группу:**
\`\`\`javascript
const addToGroup = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2", 
    "contact-uuid-3"
  ],
  groupIds: ["vip-group-uuid"]
};

fetch('/api/contacts/bulk/add-to-groups', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(addToGroup)
})
\`\`\`

2. **Добавление в несколько групп сразу:**
\`\`\`javascript
const addToMultipleGroups = {
  contactIds: ["contact-uuid-1", "contact-uuid-2"],
  groupIds: [
    "newsletter-group-uuid",
    "clients-group-uuid",
    "events-group-uuid"
  ]
};

// Каждый контакт будет добавлен во все указанные группы
\`\`\`

3. **Массовое добавление с обработкой результата:**
\`\`\`javascript
async function addContactsToGroups(contactIds, groupIds) {
  try {
    const response = await fetch('/api/contacts/bulk/add-to-groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactIds, groupIds })
    });
    
    const result = await response.json();
    
    console.log('Добавлено контактов:', result.processed);
    console.log('Не найдено контактов:', result.failed);
    
    if (result.errors.length > 0) {
      console.log('Ошибки:', result.errors);
    }
    
    return result;
  } catch (error) {
    console.error('Ошибка при добавлении в группы:', error);
  }
}
\`\`\`

4. **Добавление выбранных контактов из таблицы:**
\`\`\`javascript
// Получение выбранных контактов из UI
const selectedContacts = getSelectedContactsFromTable();
const targetGroupId = getSelectedGroupFromDropdown();

if (selectedContacts.length > 0 && targetGroupId) {
  const contactIds = selectedContacts.map(contact => contact.id);
  
  addContactsToGroups(contactIds, [targetGroupId])
    .then(result => {
      if (result.success) {
        showNotification('Контакты добавлены в группу');
        refreshContactsList();
      }
    });
}
\`\`\`

**Важные особенности:**
- ✅ **Безопасное добавление:** Дублирующиеся связи игнорируются
- ✅ **Множественность:** Один контакт может быть в нескольких группах
- ✅ **Валидация:** Проверяется существование всех групп и контактов
- ✅ **Атомарность:** Операция выполняется в транзакции
- ⚠️ **Ограничения безопасности:** Можно работать только со своими группами и контактами

**Структура ответа:**
\`\`\`javascript
{
  "success": true,
  "processed": 5,     // Количество успешно обработанных контактов
  "failed": 1,        // Количество не найденных контактов
  "errors": [         // Список ошибок (если есть)
    "Не удалось найти 1 контактов из запрошенного списка."
  ]
}
\`\`\`

**Применение:** Организация контактов по сегментам, создание списков рассылки, группировка участников мероприятий.
`
	})
	@ApiOkResponse({
		description: 'Контакты успешно добавлены в группы',
		type: ContactsBulkOperationResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					processed: 5,
					failed: 1,
					errors: [
						'Не удалось найти 1 контактов из запрошенного списка.'
					]
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Одна или несколько групп не найдены',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Группы с ID: non-existent-uuid не найдены.',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: [
						'each value in contactIds must be a UUID',
						'each value in groupIds must be a UUID'
					],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async addToGroups(
		@Body() dto: BulkUpdateGroupsDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkAddToGroupsUsecase.execute(user.id, dto)
	}
}
