import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
	ApiNoContentResponse,
	ApiNotFoundResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { DeleteGroupUsecase } from '../usecase/DeleteGroup.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
export class DeleteGroupController {
	constructor(private readonly deleteGroupUsecase: DeleteGroupUsecase) {}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удаление группы контактов',
		description: `
**Назначение:** Удаляет группу контактов и все связанные с ней данные.

**Примеры использования:**

1. **Простое удаление группы:**
\`\`\`javascript
async function deleteGroup(groupId) {
  const response = await fetch(\`/api/contacts/groups/\${groupId}\`, {
    method: 'DELETE',
    headers: {
      'X-Session-Token': getSessionToken()
    }
  });
  
  if (response.status === 204) {
    console.log('Группа успешно удалена');
    refreshGroupsList();
  }
}
\`\`\`

2. **Удаление с подтверждением:**
\`\`\`javascript
async function deleteGroupWithConfirmation(groupId, groupName) {
  const message = \`Вы уверены, что хотите удалить группу "\${groupName}"?\\n\\nВсе участники будут исключены из группы.\`;
  
  if (confirm(message)) {
    try {
      await deleteGroup(groupId);
      showNotification('Группа удалена');
    } catch (error) {
      showErrorMessage('Ошибка при удалении группы');
    }
  }
}
\`\`\`

**Как это работает:**
1. Проверяет существование группы и её принадлежность пользователю
2. Удаляет группу из базы данных
3. Все связи с контактами (членство в группе) удаляются каскадно
4. Возвращает статус 204 No Content при успешном удалении

**Важные особенности:**
- ✅ **Каскадное удаление:** Все связи контакт-группа удаляются автоматически
- ⚠️ **Необратимая операция:** Восстановить удаленную группу невозможно
- ✅ **Безопасность:** Можно удалять только свои группы
- ⚠️ **Участники сохраняются:** Контакты остаются, удаляется только группа

**Применение:** Очистка неиспользуемых групп, реорганизация структуры групп.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID группы для удаления',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@ApiNoContentResponse({
		description: 'Группа успешно удалена'
	})
	@ApiNotFoundResponse({
		description: 'Группа не найдена',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Группа не найдена',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteGroup(
		@Param('id') groupId: string,
		@Authorized() user: User
	): Promise<void> {
		await this.deleteGroupUsecase.execute(user.id, groupId)
	}
}
