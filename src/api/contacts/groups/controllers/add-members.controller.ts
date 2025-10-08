import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Post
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
import { AddMembersUsecase } from '../usecase/AddMembers.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(GroupMembershipResponseDto)
export class AddMembersController {
	constructor(private readonly addMembersUsecase: AddMembersUsecase) {}

	@Post(':id/members')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Добавление контактов в группу',
		description: `
**Назначение:** Добавляет один или несколько контактов в указанную группу.

**Процесс:**
1. Проверяет существование группы и её принадлежность пользователю
2. Проверяет существование контактов и их принадлежность пользователю
3. Добавляет контакты в группу (дубликаты игнорируются)
4. Возвращает статистику операции

**Пример использования:**
\`\`\`javascript
const membersToAdd = {
  contactIds: [
    "contact-uuid-1",
    "contact-uuid-2",
    "contact-uuid-3"
  ]
};

const response = await fetch(\`/api/contacts/groups/\${groupId}/members\`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(membersToAdd)
});

const result = await response.json();
console.log(\`Добавлено: \${result.added}, не найдено: \${result.failed}\`);
\`\`\`

**Особенности:**
- Дублирующиеся связи игнорируются без ошибок
- Можно добавлять только свои контакты
- Возвращается детальная статистика операции
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID группы для добавления контактов',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@ApiOkResponse({
		description: 'Операция завершена',
		type: GroupMembershipResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					added: 5,
					failed: 1,
					failedIds: ['non-existent-contact-id']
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
	async addMembers(
		@Param('id') groupId: string,
		@Body() groupMembersDto: GroupMembersDto,
		@Authorized() user: User
	): Promise<GroupMembershipResponseDto> {
		return await this.addMembersUsecase.execute(
			user.id,
			groupId,
			groupMembersDto.contactIds
		)
	}
}
