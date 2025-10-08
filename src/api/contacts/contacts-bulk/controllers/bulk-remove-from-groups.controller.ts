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

import { BulkUpdateGroupsDto, ContactsBulkOperationResponseDto } from '../dtos'
import { BulkRemoveFromGroupsUsecase } from '../usecase/BulkRemoveFromGroups.usecase'

@ApiTags('Контакты / Массовые операции')
@Controller('contacts/bulk')
@ApiExtraModels(ContactsBulkOperationResponseDto)
export class BulkRemoveFromGroupsController {
	constructor(
		private readonly bulkRemoveFromGroupsUsecase: BulkRemoveFromGroupsUsecase
	) {}

	@Post('remove-from-groups')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое удаление контактов из групп',
		description: `
**Назначение:** Удаляет выбранные контакты из одной или нескольких групп одновременно.

**Примеры использования:**

1. **Удаление контактов из одной группы:**
\`\`\`javascript
const removeFromGroup = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2", 
    "contact-uuid-3"
  ],
  groupIds: ["newsletter-group-uuid"]
};

fetch('/api/contacts/bulk/remove-from-groups', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(removeFromGroup)
})
\`\`\`

2. **Удаление из нескольких групп сразу:**
\`\`\`javascript
const removeFromMultipleGroups = {
  contactIds: ["contact-uuid-1", "contact-uuid-2"],
  groupIds: [
    "newsletter-group-uuid",
    "events-group-uuid",
    "inactive-group-uuid"
  ]
};

// Каждый контакт будет удален из всех указанных групп
\`\`\`

3. **Массовое удаление с обработкой результата:**
\`\`\`javascript
async function removeContactsFromGroups(contactIds, groupIds) {
  try {
    const response = await fetch('/api/contacts/bulk/remove-from-groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactIds, groupIds })
    });
    
    const result = await response.json();
    
    console.log('Удалено связей:', result.processed);
    
    if (result.success) {
      showNotification('Контакты удалены из групп');
      refreshContactsList();
    }
    
    return result;
  } catch (error) {
    console.error('Ошибка при удалении из групп:', error);
  }
}
\`\`\`

4. **Очистка всех групп для контактов:**
\`\`\`javascript
// Получаем все группы пользователя
async function clearAllGroupsForContacts(contactIds) {
  const groupsResponse = await fetch('/api/contacts/groups');
  const groups = await groupsResponse.json();
  
  const allGroupIds = groups.items.map(group => group.id);
  
  if (allGroupIds.length > 0) {
    await removeContactsFromGroups(contactIds, allGroupIds);
  }
}
\`\`\`

5. **Удаление неактивных участников:**
\`\`\`javascript
// Удаляем контакты из группы рассылки, если они не открывают письма
async function removeInactiveFromNewsletter(groupId) {
  // Получаем всех участников группы
  const contacts = await fetch(\`/api/contacts?groupId=\${groupId}\`)
    .then(r => r.json());
  
  // Фильтруем неактивных (например, без активности 3+ месяца)
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  
  const inactiveContactIds = contacts.contacts
    .filter(contact => {
      const lastActivity = contact.lastActivityAt 
        ? new Date(contact.lastActivityAt)
        : new Date(contact.createdAt);
      return lastActivity < threeMonthsAgo;
    })
    .map(contact => contact.id);
  
  if (inactiveContactIds.length > 0) {
    const confirmMessage = \`Удалить \${inactiveContactIds.length} неактивных участников из рассылки?\`;
    
    if (confirm(confirmMessage)) {
      await removeContactsFromGroups(inactiveContactIds, [groupId]);
    }
  }
}
\`\`\`

**Важные особенности:**
- ✅ **Безопасное удаление:** Работает только с вашими группами и контактами
- ✅ **Множественность:** Один контакт может быть удален из нескольких групп сразу
- ✅ **Эффективность:** Все операции выполняются одним запросом к базе
- ✅ **Идемпотентность:** Повторное удаление несуществующих связей не вызывает ошибок
- ⚠️ **Ограничения безопасности:** Нельзя удалять из чужих групп

**Как это работает:**
1. Находит все связи между указанными контактами и группами
2. Проверяет принадлежность групп пользователю (безопасность)
3. Удаляет все найденные связи одним запросом
4. Возвращает количество удаленных связей

**Структура ответа:**
\`\`\`javascript
{
  "success": true,
  "processed": 12,    // Количество удаленных связей контакт-группа
  "failed": 0,        // Всегда 0 для этой операции
  "errors": []        // Всегда пустой массив
}
\`\`\`

**Применение:** Исключение контактов из рассылок, очистка неактивных участников, реорганизация групп.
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
	async removeFromGroups(
		@Body() dto: BulkUpdateGroupsDto,
		@Authorized() user: User
	): Promise<ContactsBulkOperationResponseDto> {
		return this.bulkRemoveFromGroupsUsecase.execute(user.id, dto)
	}
}
