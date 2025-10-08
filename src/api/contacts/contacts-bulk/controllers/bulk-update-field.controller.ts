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

import { BulkUpdateFieldDto, ContactsBulkOperationResponseDto } from '../dtos'
import { BulkUpdateFieldUsecase } from '../usecase/BulkUpdateField.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(ContactsBulkOperationResponseDto)
export class BulkUpdateFieldController {
	constructor(
		private readonly bulkUpdateFieldUsecase: BulkUpdateFieldUsecase
	) {}

	@Post('update-field')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое обновление одного поля у контактов',
		description: `
**Назначение:** Устанавливает одинаковое значение для указанного поля у всех выбранных контактов.

**Примеры использования:**

1. **Обновление города для группы контактов:**
\`\`\`javascript
const updateCity = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2",
    "contact-uuid-3"
  ],
  fieldKey: "city",
  value: "Москва"
};

fetch('/api/contacts/bulk/update-field', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(updateCity)
})
\`\`\`

2. **Массовое обновление статуса:**
\`\`\`javascript
const updateStatus = {
  contactIds: ["contact-1", "contact-2", "contact-3"],
  fieldKey: "leadStatus",
  value: "Квалифицированный лид"
};

// Обновляем статус для всех выбранных контактов
\`\`\`

3. **Обновление источника привлечения:**
\`\`\`javascript
const updateSource = {
  contactIds: getSelectedContactIds(),
  fieldKey: "source",
  value: "Реклама Яндекс.Директ"
};

async function updateContactSource() {
  try {
    const response = await fetch('/api/contacts/bulk/update-field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateSource)
    });
    
    const result = await response.json();
    
    console.log(\`Обновлено контактов: \${result.processed}\`);
    console.log(\`Не найдено контактов: \${result.failed}\`);
    
    if (result.success) {
      showNotification('Источник успешно обновлен для всех контактов');
      refreshContactsList();
    }
    
  } catch (error) {
    showErrorMessage('Ошибка при обновлении поля');
  }
}
\`\`\`

4. **Обновление поля для контактов из определенной группы:**
\`\`\`javascript
// Сначала получаем контакты из группы
async function updateFieldForGroup(groupId, fieldKey, newValue) {
  // Получаем всех контактов из группы
  const contacts = await fetch(\`/api/contacts?groupId=\${groupId}\`)
    .then(r => r.json());
  
  const contactIds = contacts.contacts.map(c => c.id);
  
  if (contactIds.length > 0) {
    const updateData = {
      contactIds: contactIds,
      fieldKey: fieldKey,
      value: newValue
    };
    
    await updateContactField(updateData);
  }
}

// Пример использования
updateFieldForGroup("vip-group-uuid", "priority", "Высокий");
\`\`\`

5. **Массовое обновление с валидацией:**
\`\`\`javascript
async function bulkUpdateWithValidation(contactIds, fieldKey, value) {
  // Предварительная проверка поля
  const fieldsResponse = await fetch('/api/contacts/fields');
  const fields = await fieldsResponse.json();
  
  const field = fields.find(f => f.key === fieldKey);
  if (!field) {
    alert(\`Поле '\${fieldKey}' не существует\`);
    return;
  }
  
  if (field.isSystem) {
    alert('Нельзя массово обновлять системные поля');
    return;
  }
  
  // Выполняем обновление
  const updateData = { contactIds, fieldKey, value };
  
  try {
    const response = await fetch('/api/contacts/bulk/update-field', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData)
    });
    
    const result = await response.json();
    return result;
    
  } catch (error) {
    console.error('Ошибка обновления:', error);
    throw error;
  }
}
\`\`\`

6. **Обновление по результатам поиска:**
\`\`\`javascript
// Обновляем всех контактов, найденных по поисковому запросу
async function updateSearchResults(searchQuery, fieldKey, newValue) {
  const searchResults = await fetch(\`/api/contacts?search=\${encodeURIComponent(searchQuery)}\`)
    .then(r => r.json());
  
  if (searchResults.contacts.length > 0) {
    const contactIds = searchResults.contacts.map(c => c.id);
    
    const confirmMessage = \`Обновить поле "\${fieldKey}" для \${contactIds.length} найденных контактов?\`;
    
    if (confirm(confirmMessage)) {
      await bulkUpdateWithValidation(contactIds, fieldKey, newValue);
    }
  } else {
    alert('Контакты по запросу не найдены');
  }
}
\`\`\`

**Важные особенности:**
- ✅ **Эффективность:** Обновляет множество контактов одним запросом
- ✅ **Безопасность:** Работает только с вашими контактами и полями
- ✅ **Гибкость:** Поддерживает любые кастомные поля
- ⚠️ **Ограничения:** Системные поля нельзя обновлять массово
- ⚠️ **Перезапись:** Новое значение полностью заменяет существующее

**Валидация:**
- Поле должно существовать у пользователя
- Поле не должно быть системным
- Контакты должны принадлежать пользователю

**Структура ответа:**
\`\`\`javascript
{
  "success": true,
  "processed": 5,     // Количество успешно обновленных контактов
  "failed": 1,        // Количество не найденных контактов
  "errors": [         // Список ошибок (если есть)
    "Не удалось найти 1 контактов из запрошенного списка."
  ]
}
\`\`\`

**Применение:** Стандартизация данных, массовое исправление ошибок, обновление статусов, проставление меток.
`
	})
	@ApiOkResponse({
		description: 'Поле успешно обновлено у контактов',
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
		description: 'Поле не найдено или является системным',
		content: {
			'application/json': {
				examples: {
					'Поле не найдено': {
						value: {
							statusCode: 404,
							message:
								"Поле с ключом 'nonExistentField' не найдено.",
							error: 'Not Found'
						}
					},
					'Системное поле': {
						value: {
							statusCode: 404,
							message:
								'Системные поля не могут быть обновлены массово.',
							error: 'Not Found'
						}
					}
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
						'fieldKey should not be empty',
						'value must be a string'
					],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async updateField(
		@Body() dto: BulkUpdateFieldDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkUpdateFieldUsecase.execute(user.id, dto)
	}
}
