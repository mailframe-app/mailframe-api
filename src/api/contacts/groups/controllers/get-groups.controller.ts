import { Controller, Get, Query } from '@nestjs/common'
import {
	ApiExtraModels,
	ApiOkResponse,
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetGroupsQueryDto, GroupsResponseDto } from '../dtos'
import { GetGroupsUsecase } from '../usecase/GetGroups.usecase'

@ApiTags('Контакты / Группы')
@Controller('contacts/groups')
@ApiExtraModels(GroupsResponseDto)
export class GetGroupsController {
	constructor(private readonly getGroupsUsecase: GetGroupsUsecase) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка групп',
		description: `
**Назначение:** Возвращает список групп пользователя с поддержкой пагинации, поиска и сортировки.

**Возможности:**
- **Пагинация:** Постраничный вывод групп
- **Поиск:** По названию группы (регистронезависимый)
- **Сортировка:** По названию, дате создания или обновления
- **Статистика:** Количество контактов в каждой группе

**Пример использования:**
\`\`\`javascript
// Получение первых 10 групп с поиском
const params = new URLSearchParams({
  page: '1',
  limit: '10',
  search: 'клиенты',
  sortBy: 'name',
  order: 'asc'
});

const response = await fetch(\`/api/contacts/groups?\${params}\`, {
  headers: { 'X-Session-Token': getSessionToken() }
});

const data = await response.json();
console.log(\`Найдено \${data.total} групп\`);
data.items.forEach(group => {
  console.log(\`\${group.name}: \${group.stats.contactsCount} контактов\`);
});
\`\`\`

**Параметры запроса:**
- \`page\` - номер страницы (по умолчанию: 1)
- \`limit\` - записей на странице (1-100, по умолчанию: 20)
- \`search\` - поиск по названию
- \`sortBy\` - поле сортировки: name, createdAt, updatedAt
- \`order\` - направление: asc, desc
`
	})
	@ApiQuery({
		name: 'page',
		required: false,
		type: Number,
		description: 'Номер страницы',
		example: 1
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		type: Number,
		description: 'Количество групп на странице (1-100)',
		example: 20
	})
	@ApiQuery({
		name: 'search',
		required: false,
		type: String,
		description: 'Поиск по названию группы',
		example: 'клиенты'
	})
	@ApiQuery({
		name: 'sortBy',
		required: false,
		enum: ['name', 'createdAt', 'updatedAt'],
		description: 'Поле для сортировки',
		example: 'name'
	})
	@ApiQuery({
		name: 'order',
		required: false,
		enum: ['asc', 'desc'],
		description: 'Направление сортировки',
		example: 'asc'
	})
	@ApiOkResponse({
		description: 'Список групп успешно получен',
		type: GroupsResponseDto,
		content: {
			'application/json': {
				example: {
					items: [
						{
							id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
							name: 'VIP клиенты',
							description: 'Приоритетные клиенты',
							color: '#FF6B35',
							createdAt: '2024-01-10T10:30:00.000Z',
							updatedAt: '2024-01-15T12:00:00.000Z',
							stats: {
								contactsCount: 42,
								lastUpdated: '2024-01-15T12:00:00.000Z'
							}
						},
						{
							id: 'b2c3d4e5-f6a1-7890-abcd-ef1234567890',
							name: 'Потенциальные клиенты',
							description: 'Лиды для обработки',
							color: '#4A90E2',
							createdAt: '2024-01-12T14:20:00.000Z',
							updatedAt: '2024-01-12T14:20:00.000Z',
							stats: {
								contactsCount: 18,
								lastUpdated: '2024-01-12T14:20:00.000Z'
							}
						}
					],
					total: 15
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getGroups(
		@Query() query: GetGroupsQueryDto,
		@Authorized() user: User
	): Promise<GroupsResponseDto> {
		return await this.getGroupsUsecase.execute(user.id, query)
	}
}
