import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiExtraModels,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { BulkRestoreDto, ContactsBulkOperationResponseDto } from '../dtos'
import { BulkRestoreUsecase } from '../usecase/BulkRestore.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(ContactsBulkOperationResponseDto)
export class BulkRestoreController {
	constructor(private readonly bulkRestoreUsecase: BulkRestoreUsecase) {}

	@Post('restore')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое восстановление контактов из корзины',
		description: `
**Назначение:** Восстанавливает выбранные контакты из корзины с проверкой конфликтов по email.

**Примеры использования:**

1. **Простое восстановление контактов:**
\`\`\`javascript
const restoreContacts = {
  contactIds: [
    "deleted-contact-uuid-1",
    "deleted-contact-uuid-2",
    "deleted-contact-uuid-3"
  ]
};

fetch('/api/contacts/bulk/restore', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(restoreContacts)
})
\`\`\`

2. **Восстановление с обработкой результата:**
\`\`\`javascript
async function restoreSelectedContacts(contactIds) {
  try {
    const response = await fetch('/api/contacts/bulk/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactIds })
    });
    
    const result = await response.json();
    
    console.log(\`Восстановлено контактов: \${result.processed}\`);
    console.log(\`Не удалось восстановить: \${result.failed}\`);
    
    if (result.errors.length > 0) {
      console.log('Конфликты:', result.errors);
      showConflictDialog(result.errors);
    }
    
    if (result.processed > 0) {
      showNotification(\`\${result.processed} контактов восстановлено\`);
      refreshContactsList();
      refreshTrashList();
    }
    
    return result;
  } catch (error) {
    console.error('Ошибка при восстановлении:', error);
  }
}
\`\`\`

3. **Восстановление всех контактов из корзины:**
\`\`\`javascript
async function restoreAllFromTrash() {
  // Получаем все контакты из корзины
  const trashResponse = await fetch('/api/contacts/trash');
  const trashData = await trashResponse.json();
  
  if (trashData.contacts.length === 0) {
    alert('Корзина пуста');
    return;
  }
  
  const contactIds = trashData.contacts.map(contact => contact.id);
  const confirmMessage = \`Восстановить все \${contactIds.length} контактов из корзины?\`;
  
  if (confirm(confirmMessage)) {
    await restoreSelectedContacts(contactIds);
  }
}
\`\`\`

4. **Восстановление с предварительной проверкой конфликтов:**
\`\`\`javascript
async function safeRestore(contactIds) {
  // Сначала получаем информацию о контактах в корзине
  const trashContacts = await fetch('/api/contacts/trash')
    .then(r => r.json())
    .then(data => data.contacts.filter(c => contactIds.includes(c.id)));
  
  // Получаем активные контакты для проверки email-конфликтов
  const activeContacts = await fetch('/api/contacts')
    .then(r => r.json())
    .then(data => data.contacts);
  
  const activeEmails = new Set(activeContacts.map(c => c.email));
  
  // Разделяем на безопасные для восстановления и конфликтные
  const safeToRestore = [];
  const conflictingContacts = [];
  
  trashContacts.forEach(contact => {
    if (activeEmails.has(contact.email)) {
      conflictingContacts.push(contact);
    } else {
      safeToRestore.push(contact.id);
    }
  });
  
  // Показываем предупреждения о конфликтах
  if (conflictingContacts.length > 0) {
    const conflictMessage = conflictingContacts
      .map(c => \`• \${c.email} - уже есть активный контакт\`)
      .join('\\n');
    
    alert(\`Конфликты email:\\n\${conflictMessage}\\n\\nВосстановление только безопасных контактов.\`);
  }
  
  // Восстанавливаем только безопасные
  if (safeToRestore.length > 0) {
    await restoreSelectedContacts(safeToRestore);
  }
}
\`\`\`

5. **Восстановление по фильтру даты:**
\`\`\`javascript
async function restoreRecentlyDeleted(daysAgo = 7) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
  
  // Получаем контакты из корзины
  const trashContacts = await fetch('/api/contacts/trash')
    .then(r => r.json())
    .then(data => data.contacts);
  
  // Фильтруем недавно удаленные
  const recentlyDeleted = trashContacts
    .filter(contact => {
      const deletedAt = new Date(contact.deletedAt);
      return deletedAt >= cutoffDate;
    })
    .map(contact => contact.id);
  
  if (recentlyDeleted.length > 0) {
    const message = \`Найдено \${recentlyDeleted.length} контактов, удаленных за последние \${daysAgo} дней. Восстановить?\`;
    
    if (confirm(message)) {
      await restoreSelectedContacts(recentlyDeleted);
    }
  } else {
    alert(\`Недавно удаленных контактов (за \${daysAgo} дней) не найдено\`);
  }
}
\`\`\`

**Важные особенности:**
- ✅ **Проверка конфликтов:** Автоматически проверяет конфликты по email
- ✅ **Частичное восстановление:** Восстанавливает только безопасные контакты
- ✅ **Детальная отчетность:** Указывает причину каждого конфликта
- ⚠️ **Ограничение по email:** Нельзя восстановить если есть активный контакт с таким же email
- ⚠️ **Безопасность:** Можно восстанавливать только свои удаленные контакты

**Как это работает:**
1. Находит контакты в корзине (isDeleted: true) по указанным ID
2. Извлекает email-адреса этих контактов
3. Проверяет наличие активных контактов с такими же email
4. Восстанавливает только те контакты, для которых нет email-конфликтов
5. Возвращает детальный отчет с ошибками для конфликтующих контактов

**Структура ответа:**
\`\`\`javascript
{
  "success": false,        // false если есть не восстановленные контакты
  "processed": 3,          // Количество успешно восстановленных
  "failed": 2,             // Количество не восстановленных (не найдены + конфликты)
  "errors": [              // Детальные причины конфликтов
    "Контакт с email 'john@example.com' не может быть восстановлен, так как активный контакт с таким email уже существует.",
    "Контакт с email 'jane@example.com' не может быть восстановлен, так как активный контакт с таким email уже существует."
  ]
}
\`\`\`

**Применение:** Восстановление случайно удаленных контактов, возврат контактов после очистки, восстановление архивных данных.
`
	})
	@ApiResponse({
		status: 200,
		description: 'Операция успешно завершена',
		type: ContactsBulkOperationResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async restore(
		@Body() dto: BulkRestoreDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkRestoreUsecase.execute(user.id, dto)
	}
}
