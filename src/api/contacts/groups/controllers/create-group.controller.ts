import { Body, Controller, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiExtraModels,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { CreateGroupDto, GroupResponseDto } from '../dtos'
import { CreateGroupUsecase } from '../usecase/CreateGroup.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(GroupResponseDto)
export class CreateGroupController {
	constructor(private readonly createGroupUsecase: CreateGroupUsecase) {}

	@Post()
	@ApiOperation({
		summary: 'Создание новой группы контактов',
		description: `
**Назначение:** Создает новую группу для организации контактов.

**Процесс:**
1. Проверяет уникальность названия группы у пользователя
2. Создает группу с указанными параметрами
3. Возвращает данные созданной группы

**Пример использования:**
\`\`\`javascript
const newGroup = {
  name: "VIP клиенты",
  description: "Приоритетные клиенты компании",
  color: "#FF6B35"
};

const response = await fetch('/api/contacts/groups', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(newGroup)
});

const group = await response.json();
console.log('Создана группа:', group.name);
\`\`\`

**Обязательные поля:**
- \`name\` - уникальное название группы

**Опциональные поля:**
- \`description\` - описание группы
- \`color\` - цвет в формате HEX (#RRGGBB)
`
	})
	@ApiCreatedResponse({
		description: 'Группа успешно создана',
		type: GroupResponseDto,
		content: {
			'application/json': {
				example: {
					id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
					name: 'VIP клиенты',
					description: 'Приоритетные клиенты компании',
					color: '#FF6B35',
					createdAt: '2024-01-15T10:30:00.000Z',
					updatedAt: '2024-01-15T10:30:00.000Z',
					stats: {
						contactsCount: 0,
						lastUpdated: '2024-01-15T10:30:00.000Z'
					}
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
					message: "Группа с названием 'VIP клиенты' уже существует",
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
					message: [
						'name should not be empty',
						'Цвет должен быть в формате HEX (#RRGGBB)'
					],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createGroup(
		@Body() createGroupDto: CreateGroupDto,
		@Authorized() user: User
	): Promise<GroupResponseDto> {
		return await this.createGroupUsecase.execute(user.id, createGroupDto)
	}
}
