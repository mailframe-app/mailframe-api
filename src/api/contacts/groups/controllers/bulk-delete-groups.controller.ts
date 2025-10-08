import { Body, Controller, Delete, HttpCode, HttpStatus } from '@nestjs/common'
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

import { BulkDeleteGroupsDto, BulkOperationResponseDto } from '../dtos'
import { BulkDeleteGroupsUsecase } from '../usecase/BulkDeleteGroups.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups/bulk')
@ApiExtraModels(BulkOperationResponseDto)
export class BulkDeleteGroupsController {
	constructor(
		private readonly bulkDeleteGroupsUsecase: BulkDeleteGroupsUsecase
	) {}

	@Delete('delete')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Массовое удаление групп контактов',
		description: `
**Назначение:** Удаляет одну или несколько групп контактов за один запрос.

**Процесс:**
1. Проверяет существование каждой группы и её принадлежность пользователю
2. Удаляет все найденные группы
3. Возвращает статистику операции

**Пример использования:**
\`\`\`javascript
const groupsToDelete = {
  groupIds: [
    "group-uuid-1",
    "group-uuid-2",
    "group-uuid-3"
  ]
};

const response = await fetch('/api/contacts/groups/bulk/delete', {
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(groupsToDelete)
});

const result = await response.json();
console.log(\`Удалено групп: \${result.processed}\`);
\`\`\`

**Важно:** При удалении группы автоматически удаляются все связи с контактами (каскадное удаление).
`
	})
	@ApiOkResponse({
		description: 'Операция завершена',
		type: BulkOperationResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					processed: 2,
					failed: 1,
					failedIds: ['non-existent-group-id']
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async bulkDeleteGroups(
		@Body() bulkDeleteGroupsDto: BulkDeleteGroupsDto,
		@Authorized() user: User
	): Promise<BulkOperationResponseDto> {
		return await this.bulkDeleteGroupsUsecase.execute(
			user.id,
			bulkDeleteGroupsDto.groupIds
		)
	}
}
