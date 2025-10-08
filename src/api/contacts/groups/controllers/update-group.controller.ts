import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Patch
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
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

import { GroupResponseDto, UpdateGroupDto } from '../dtos'
import { UpdateGroupUsecase } from '../usecase/UpdateGroup.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(GroupResponseDto)
export class UpdateGroupController {
	constructor(private readonly updateGroupUsecase: UpdateGroupUsecase) {}

	@HttpCode(HttpStatus.OK)
	@Patch(':id')
	@ApiOperation({
		summary: 'Обновление группы контактов',
		description: `
**Назначение:** Обновляет данные существующей группы контактов.

**Примеры использования:**

1. **Изменение названия группы:**
\`\`\`javascript
const updateData = {
  name: "VIP Клиенты 2025"
};

const response = await fetch(\`/api/contacts/groups/\${groupId}\`, {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(updateData)
});

const updatedGroup = await response.json();
console.log('Группа обновлена:', updatedGroup.name);
\`\`\`

2. **Полное обновление группы:**
\`\`\`javascript
const updateData = {
  name: "Активные клиенты",
  description: "Клиенты с покупками за последние 6 месяцев",
  color: "#28a745"
};

async function updateGroup(groupId, data) {
  try {
    const response = await fetch(\`/api/contacts/groups/\${groupId}\`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Token': getSessionToken()
      },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      const result = await response.json();
      showNotification('Группа успешно обновлена');
      refreshGroupsList();
      return result;
    }
  } catch (error) {
    showErrorMessage('Ошибка при обновлении группы');
  }
}
\`\`\`

3. **Изменение только цвета:**
\`\`\`javascript
const changeColor = {
  color: "#dc3545" // Красный цвет для важных групп
};

await updateGroup(groupId, changeColor);
\`\`\`

**Как это работает:**
1. Проверяет существование группы и её принадлежность пользователю
2. Валидирует новое имя (если передано) на уникальность среди групп пользователя
3. Обновляет указанные поля: \`name\`, \`description\`, \`color\`
4. Возвращает обновлённые данные группы со статистикой

**Важные особенности:**
- ✅ **Частичное обновление:** Можно обновить только нужные поля
- ✅ **Валидация уникальности:** Проверяет уникальность нового названия
- ✅ **Валидация цвета:** Цвет должен быть в формате HEX (#RRGGBB)
- ✅ **Безопасность:** Можно обновлять только свои группы
- ⚠️ **Участники сохраняются:** Обновление группы не влияет на её участников

**Применение:** Переименование групп, изменение описаний, цветовая маркировка.
`
	})
	@ApiParam({
		name: 'id',
		description: 'ID группы для обновления',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	@ApiOkResponse({
		description: 'Группа успешно обновлена',
		type: GroupResponseDto,
		content: {
			'application/json': {
				example: {
					id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
					name: 'VIP Клиенты',
					description: 'Приоритетные клиенты компании',
					color: '#FF6B35',
					createdAt: '2024-01-10T10:30:00.000Z',
					updatedAt: '2024-01-15T12:00:00.000Z',
					stats: {
						contactsCount: 42,
						lastUpdated: '2024-01-15T12:00:00.000Z'
					}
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
	@ApiConflictResponse({
		description: 'Группа с таким названием уже существует',
		content: {
			'application/json': {
				example: {
					statusCode: 409,
					message: "Группа с названием 'VIP Клиенты' уже существует",
					error: 'Conflict'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: ['Цвет должен быть в формате HEX (#RRGGBB)'],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async updateGroup(
		@Param('id') groupId: string,
		@Body() updateGroupDto: UpdateGroupDto,
		@Authorized() user: User
	): Promise<GroupResponseDto> {
		return await this.updateGroupUsecase.execute(
			user.id,
			groupId,
			updateGroupDto
		)
	}
}
