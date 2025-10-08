import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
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

import { DeleteContactResponseDto } from '../dtos'
import { DeleteContactUsecase } from '../usecase/DeleteContact/DeleteContact.usecase'

@ApiTags('Контакты / Базовые действия')
@Controller('contacts')
@ApiExtraModels(DeleteContactResponseDto)
export class DeleteContactController {
	constructor(private readonly deleteContactUsecase: DeleteContactUsecase) {}

	@Delete(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Перемещение контакта в корзину (мягкое удаление)',
		description: `
**Назначение:** Безопасно перемещает контакт в "корзину", делая его неактивным, но сохраняя возможность восстановления.

**Как использовать:**

1. **Удаление одного контакта:**
\`\`\`javascript
const contactId = 'cuid_1234567890abcdef';

fetch('/api/contacts/' + contactId, {
  method: 'DELETE'
})
.then(response => response.json())
.then(result => {
  if (result.success) {
    console.log('Контакт перемещен в корзину');
    // Обновить список контактов в UI
    removeContactFromList(contactId);
  }
});
\`\`\`

2. **Удаление с подтверждением:**
\`\`\`javascript
function deleteContact(contactId, contactEmail) {
  if (confirm('Переместить контакт ' + contactEmail + ' в корзину?')) {
    fetch('/api/contacts/' + contactId, {
      method: 'DELETE'
    })
    .then(response => {
      if (response.ok) {
        showNotification('Контакт перемещен в корзину');
        location.reload(); // или обновить список динамически
      }
    });
  }
}
\`\`\`

3. **Массовое удаление контактов:**
\`\`\`javascript
async function deleteMultipleContacts(contactIds) {
  const deletePromises = contactIds.map(id => 
    fetch('/api/contacts/' + id, { method: 'DELETE' })
  );
  
  try {
    const results = await Promise.all(deletePromises);
    const successCount = results.filter(r => r.ok).length;
    console.log(successCount + ' контактов перемещено в корзину');
    // Обновить UI
  } catch (error) {
    console.error('Ошибка при удалении:', error);
  }
}
\`\`\`

4. **Обработка ошибок и уведомлений:**
\`\`\`javascript
async function deleteContactWithErrorHandling(contactId) {
  try {
    const response = await fetch('/api/contacts/' + contactId, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      const result = await response.json();
      showSuccessMessage(result.message);
      return true;
    } else {
      const error = await response.json();
      showErrorMessage(error.message || 'Не удалось удалить контакт');
      return false;
    }
  } catch (error) {
    showErrorMessage('Ошибка сети при удалении контакта');
    return false;
  }
}
\`\`\`

**Важные особенности для фронтенда:**
- ⚠️ **Мягкое удаление** - контакт НЕ удаляется физически
- ✅ **Возможность восстановления** - контакт можно восстановить из корзины
- ✅ **Безопасность** - можно удалять только свои контакты
- ✅ **Немедленный эффект** - контакт сразу исчезает из основного списка

**После удаления:**
- Контакт перестает отображаться в обычном списке (\`GET /contacts\`)
- Контакт появляется в корзине (\`GET /contacts/trash\`)
- Можно восстановить через \`PATCH /contacts/trash/:id/restore\`
- Можно удалить навсегда через \`DELETE /contacts/trash/:id\`

**Обработка ошибок:**
- **404 Not Found** - Контакт не найден или уже удален
- **401 Unauthorized** - Неавторизованный пользователь

**UI рекомендации:**
- Показывайте подтверждение перед удалением
- Предлагайте возможность отмены (undo) сразу после удаления
- Информируйте о возможности восстановления из корзины
`
	})
	@ApiParam({
		name: 'id',
		description: 'Уникальный идентификатор контакта для удаления',
		type: String,
		example: 'cuid_1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Контакт успешно перемещен в корзину',
		type: DeleteContactResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Контакт успешно удален'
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
	async deleteContact(
		@Param('id') contactId: string,
		@Authorized() user: User
	): Promise<DeleteContactResponseDto> {
		return await this.deleteContactUsecase.execute(user.id, contactId)
	}
}
