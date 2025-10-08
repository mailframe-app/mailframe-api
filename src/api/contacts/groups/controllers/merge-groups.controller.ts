import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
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

import { BulkOperationResponseDto, MergeGroupsDto } from '../dtos'
import { MergeGroupsUsecase } from '../usecase/MergeGroups.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups/bulk')
@ApiExtraModels(BulkOperationResponseDto)
export class MergeGroupsController {
	constructor(private readonly mergeGroupsUsecase: MergeGroupsUsecase) {}

	@Post('merge')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Объединение групп контактов',
		description: `
**Назначение:** Переносит всех участников из нескольких исходных групп в одну целевую группу.

**Процесс:**
1. Проверяет существование всех указанных групп и их принадлежность пользователю
2. Переносит всех уникальных участников из исходных групп в целевую
3. Опционально удаляет исходные группы после переноса

**Пример использования:**
\`\`\`javascript
const mergeOptions = {
  sourceGroupIds: [
    "old-clients-group-id",
    "inactive-clients-group-id"
  ],
  targetGroupId: "all-clients-group-id",
  deleteSourceGroups: true
};

const response = await fetch('/api/contacts/groups/bulk/merge', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(mergeOptions)
});

const result = await response.json();
console.log(\`Объединено групп: \${result.processed}\`);
\`\`\`

**Особенности:**
- Дублирующиеся контакты автоматически исключаются
- Можно объединить несколько групп в одну
- Исходные группы можно сохранить или удалить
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
					failed: 0
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Одна или несколько групп не найдены',
		content: {
			'application/json': {
				examples: {
					'Целевая группа': {
						value: {
							statusCode: 404,
							message: 'Целевая группа не найдена',
							error: 'Not Found'
						}
					},
					'Исходные группы': {
						value: {
							statusCode: 404,
							message:
								'Одна или несколько исходных групп не найдены',
							error: 'Not Found'
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async mergeGroups(
		@Body() mergeGroupsDto: MergeGroupsDto,
		@Authorized() user: User
	): Promise<BulkOperationResponseDto> {
		return await this.mergeGroupsUsecase.execute(user.id, mergeGroupsDto)
	}
}
