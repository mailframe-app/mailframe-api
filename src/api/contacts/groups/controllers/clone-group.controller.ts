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

import { CloneGroupDto, CloneGroupResponseDto } from '../dtos'
import { CloneGroupUsecase } from '../usecase/CloneGroup.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(CloneGroupResponseDto)
export class CloneGroupController {
	constructor(private readonly cloneGroupUsecase: CloneGroupUsecase) {}

	@Post(':id/clone')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Клонирование группы контактов',
		description: `
**Назначение:** Создает копию существующей группы с возможностью копирования участников.

**Процесс:**
1. Проверяет существование группы и её принадлежность пользователю
2. Создает новую группу с тем же описанием и цветом
3. Опционально копирует всех участников из оригинальной группы

**Пример использования:**
\`\`\`javascript
const cloneOptions = {
  newName: "Копия VIP клиентов",
  includeMembers: true
};

const response = await fetch(\`/api/contacts/groups/\${groupId}/clone\`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(cloneOptions)
});

const result = await response.json();
console.log(\`Создана группа: \${result.newGroupName}\`);
console.log(\`Скопировано контактов: \${result.contactsCopied}\`);
\`\`\`

**Параметры:**
- \`newName\` - название новой группы (по умолчанию: "Копия {название}")
- \`includeMembers\` - копировать участников (по умолчанию: true)
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID группы для клонирования',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@ApiOkResponse({
		description: 'Группа успешно клонирована',
		type: CloneGroupResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					newGroupId: 'b2c3d4e5-f6a1-7890-abcd-ef1234567890',
					newGroupName: 'Копия VIP клиентов',
					contactsCopied: 42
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
	async cloneGroup(
		@Param('id') groupId: string,
		@Body() cloneGroupDto: CloneGroupDto,
		@Authorized() user: User
	): Promise<CloneGroupResponseDto> {
		return await this.cloneGroupUsecase.execute(
			user.id,
			groupId,
			cloneGroupDto
		)
	}
}
