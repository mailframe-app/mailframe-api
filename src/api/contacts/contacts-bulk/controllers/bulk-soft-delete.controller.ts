import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiExtraModels,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { BulkDeleteDto, ContactsBulkOperationResponseDto } from '../dtos'
import { BulkSoftDeleteUsecase } from '../usecase/BulkSoftDelete.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(ContactsBulkOperationResponseDto)
export class BulkSoftDeleteController {
	constructor(
		private readonly bulkSoftDeleteUsecase: BulkSoftDeleteUsecase
	) {}

	@Post('delete')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое перемещение контактов в корзину',
		description: `
**Назначение:** Безопасно перемещает множество контактов в корзину (мягкое удаление) за одну операцию.

**Примеры использования:**

1. **Удаление выбранных контактов:**
\`\`\`javascript
const deleteContacts = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2",
    "contact-uuid-3"
  ]
};

fetch('/api/contacts/bulk/delete', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(deleteContacts)
})
\`\`\`

2. **Удаление с подтверждением:**
\`\`\`javascript
async function deleteSelectedContacts(contactIds) {
  const confirmMessage = \`Переместить \${contactIds.length} контактов в корзину?\`;
  
  if (confirm(confirmMessage)) {
    try {
      const response = await fetch('/api/contacts/bulk/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactIds })
      });
      
      const result = await response.json();
      
      if (result.success) {
        showNotification(\`\${result.processed} контактов перемещено в корзину\`);
        refreshContactsList();
      }
      
      if (result.failed > 0) {
        console.warn(\`\${result.failed} контактов не удалось удалить\`);
      }
      
    } catch (error) {
      showErrorMessage('Ошибка при удалении контактов');
    }
  }
}
\`\`\`

3. **Удаление контактов из таблицы:**
\`\`\`javascript
// Функция для получения выбранных строк таблицы
function deleteSelectedFromTable() {
  const checkboxes = document.querySelectorAll('.contact-checkbox:checked');
  const contactIds = Array.from(checkboxes).map(cb => cb.value);
  
  if (contactIds.length === 0) {
    alert('Выберите контакты для удаления');
    return;
  }
  
  deleteSelectedContacts(contactIds);
}
\`\`\`

4. **Удаление по фильтру:**
\`\`\`javascript
// Сначала получаем список контактов по фильтру
async function deleteContactsByFilter(filterCriteria) {
  // Получаем контакты по фильтру
  const contacts = await getContactsByFilter(filterCriteria);
  const contactIds = contacts.map(contact => contact.id);
  
  if (contactIds.length > 0) {
    const message = \`Найдено \${contactIds.length} контактов. Удалить все?\`;
    if (confirm(message)) {
      await deleteSelectedContacts(contactIds);
    }
  } else {
    alert('Контакты по заданному фильтру не найдены');
  }
}
\`\`\`

5. **Удаление неактивных контактов:**
\`\`\`javascript
// Пример удаления контактов без активности более 6 месяцев
async function cleanupInactiveContacts() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  // Получаем неактивные контакты
  const inactiveContacts = await fetch('/api/contacts?' + new URLSearchParams({
    filters: JSON.stringify({
      lastActivityAt: { before: sixMonthsAgo.toISOString() }
    })
  }));
  
  const data = await inactiveContacts.json();
  const contactIds = data.contacts.map(c => c.id);
  
  if (contactIds.length > 0) {
    await deleteSelectedContacts(contactIds);
  }
}
\`\`\`

**Важные особенности:**
- ⚠️ **Мягкое удаление:** Контакты НЕ удаляются физически
- ✅ **Возможность восстановления:** Можно восстановить из корзины
- ✅ **Безопасность:** Можно удалять только свои контакты
- ✅ **Быстродействие:** Эффективнее чем множественные одиночные запросы
- ✅ **Отчетность:** Подробная статистика операции

**После удаления:**
- Контакты исчезают из основного списка (\`GET /contacts\`)
- Контакты появляются в корзине (\`GET /contacts/trash\`)
- Можно восстановить через \`POST /contacts/bulk/restore\`
- Можно удалить навсегда через корзину

**Структура ответа:**
\`\`\`javascript
{
  "success": true,
  "processed": 8,     // Успешно удаленных контактов
  "failed": 2,        // Не найденных/уже удаленных контактов
  "errors": [         // Список ошибок (если есть)
    "Не удалось найти или обновить 2 контактов. Возможно, они уже были удалены или не принадлежат вам."
  ]
}
\`\`\`

**Применение:** Очистка старых контактов, удаление дубликатов, массовое управление списками.
`
	})
	@ApiOkResponse({
		description: 'Контакты успешно перемещены в корзину',
		type: ContactsBulkOperationResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					processed: 8,
					failed: 2,
					errors: [
						'Не удалось найти или обновить 2 контактов. Возможно, они уже были удалены или не принадлежат вам.'
					]
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async softDelete(
		@Body() dto: BulkDeleteDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkSoftDeleteUsecase.execute(user.id, dto)
	}
}
