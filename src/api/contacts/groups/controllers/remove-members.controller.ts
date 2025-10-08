import {
	Body,
	Controller,
	Delete,
	HttpCode,
	HttpStatus,
	Param
} from '@nestjs/common'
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

import { GroupMembersDto, GroupMembershipResponseDto } from '../dtos'
import { RemoveMembersUsecase } from '../usecase/RemoveMembers.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(GroupMembershipResponseDto)
export class RemoveMembersController {
	constructor(private readonly removeMembersUsecase: RemoveMembersUsecase) {}

	@Delete(':id/members')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Удаление контактов из группы',
		description: `
**Назначение:** Удаляет один или несколько контактов из указанной группы.

**Примеры использования:**

1. **Удаление контактов из группы:**
\`\`\`javascript
const membersToRemove = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2",
    "contact-uuid-3"
  ]
};

const response = await fetch(\`/api/contacts/groups/\${groupId}/members\`, {
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(membersToRemove)
});

const result = await response.json();
console.log(\`Удалено: \${result.removed} контактов\`);
\`\`\`

2. **Удаление с обработкой результата:**
\`\`\`javascript
async function removeContactsFromGroup(groupId, contactIds) {
  try {
    const response = await fetch(\`/api/contacts/groups/\${groupId}/members\`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Token': getSessionToken()
      },
      body: JSON.stringify({ contactIds })
    });
    
    const result = await response.json();
    
    if (result.success) {
      showNotification(\`\${result.removed} контактов удалено из группы\`);
      refreshGroupMembersList();
    }
    
    return result;
  } catch (error) {
    console.error('Ошибка при удалении из группы:', error);
  }
}
\`\`\`

**Как это работает:**
1. Проверяет существование группы и её принадлежность пользователю
2. Удаляет связи между группой и указанными контактами
3. Возвращает отчёт о количестве удалённых связей

**Важные особенности:**
- ✅ **Безопасность:** Можно удалять только из своих групп
- ✅ **Идемпотентность:** Удаление несуществующих связей не вызывает ошибок
- ✅ **Быстродействие:** Все связи удаляются одним запросом
- ⚠️ **Контакты сохраняются:** Удаляется только членство в группе, не сами контакты

**Применение:** Исключение контактов из рассылок, очистка групп, управление участниками.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID группы для удаления контактов',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@ApiOkResponse({
		description: 'Операция завершена',
		type: GroupMembershipResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					removed: 3
				}
			}
		}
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
	async removeMembers(
		@Param('id') groupId: string,
		@Body() groupMembersDto: GroupMembersDto,
		@Authorized() user: User
	): Promise<GroupMembershipResponseDto> {
		return await this.removeMembersUsecase.execute(
			user.id,
			groupId,
			groupMembersDto.contactIds
		)
	}
}
