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

import { GetContactsQueryDto, GetContactsResponseDto } from '../dtos'
import { GetContactsUsecase } from '../usecase/GetContacts/GetContacts.usecase'

@ApiTags('Контакты / Базовые действия')
@Controller('contacts')
@ApiExtraModels(GetContactsResponseDto)
export class GetContactsController {
	constructor(private readonly getContactsUsecase: GetContactsUsecase) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка контактов',
		description: `
**Назначение:** Возвращает список контактов пользователя с возможностями пагинации, поиска, сортировки и фильтрации.

**Примеры использования:**

1. **Простой запрос (первые 25 контактов):**
\`\`\`javascript
fetch('/api/contacts')
\`\`\`

2. **Пагинация:**
\`\`\`javascript
// Вторая страница по 50 записей
fetch('/api/contacts?page=2&limit=50')
\`\`\`

3. **Поиск по email и всем полям:**
\`\`\`javascript
// Найти все контакты с "ivan" в email или любом поле
fetch('/api/contacts?search=ivan')
\`\`\`

4. **Сортировка:**
\`\`\`javascript
// По дате создания (новые первые)
fetch('/api/contacts?sortBy=createdAt&sortOrder=desc')

// По email в алфавитном порядке
fetch('/api/contacts?sortBy=email&sortOrder=asc')

// По кастомному полю "fullName"
fetch('/api/contacts?sortBy=fullName&sortOrder=asc')
\`\`\`

5. **Фильтрация по группе:**
\`\`\`javascript
// Показать только контакты из конкретной группы
fetch('/api/contacts?groupId=uuid-group-1')
\`\`\`

6. **Сложная фильтрация (JSON):**
\`\`\`javascript
const filters = {
  "status": ["ACTIVE", "SUBSCRIBED"],
  "city": ["Москва", "Санкт-Петербург"],
  "groupIds": ["uuid-group-1", "uuid-group-2"]
};

fetch('/api/contacts?filters=' + encodeURIComponent(JSON.stringify(filters)))
\`\`\`

7. **Комплексный запрос:**
\`\`\`javascript
const params = new URLSearchParams({
  page: '1',
  limit: '25',
  search: 'ivan',
  sortBy: 'fullName',
  sortOrder: 'asc',
  filters: JSON.stringify({
    "status": ["ACTIVE"],
    "city": ["Москва"]
  })
});

fetch('/api/contacts?' + params.toString())
\`\`\`

**Структура ответа:**
- \`contacts\` - массив контактов с динамическими полями
- \`pagination\` - информация о пагинации (page, limit, total, totalPages)
- Каждый контакт содержит системные поля (id, email, status) + все кастомные поля как свойства верхнего уровня

**Доступные поля для сортировки:**
- Системные: \`email\`, \`createdAt\`, \`status\`, \`engagementScore\`
- Кастомные: любое поле из \`GET /contacts/fields\` (используйте \`key\` поля)

**Доступные фильтры:**
- \`status\` - массив статусов контактов
- \`groupIds\` - массив ID групп
- Любое кастомное поле - массив значений для фильтрации
`
	})
	@ApiQuery({
		name: 'page',
		required: false,
		type: Number,
		description: 'Номер страницы (по умолчанию 1)',
		example: 1
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		type: Number,
		description: 'Записей на странице (по умолчанию 25, макс 100)',
		example: 25
	})
	@ApiQuery({
		name: 'search',
		required: false,
		type: String,
		description: 'Поиск по email и значениям полей',
		example: 'ivan'
	})
	@ApiQuery({
		name: 'sortBy',
		required: false,
		type: String,
		description: 'Поле для сортировки',
		example: 'createdAt'
	})
	@ApiQuery({
		name: 'sortOrder',
		required: false,
		enum: ['asc', 'desc'],
		description: 'Направление сортировки',
		example: 'desc'
	})
	@ApiQuery({
		name: 'groupId',
		required: false,
		type: String,
		description: 'Фильтр по ID группы',
		example: 'uuid-group-1'
	})
	@ApiQuery({
		name: 'filters',
		required: false,
		type: String,
		description: 'JSON-строка для сложной фильтрации',
		example: '{"status":["ACTIVE"],"city":["Москва"]}'
	})
	@ApiOkResponse({
		description: 'Список контактов успешно получен',
		type: GetContactsResponseDto,
		content: {
			'application/json': {
				example: {
					contacts: [
						{
							id: 'cuid_1234567890abcdef',
							email: 'ivan.ivanov@example.com',
							status: 'ACTIVE',
							// Кастомные поля добавляются динамически
							fullName: 'Иван Иванов',
							city: 'Москва',
							phone: '+7 (999) 123-45-67',
							// Массив групп контакта
							groups: [
								{
									id: 'uuid-group-1',
									name: 'VIP Клиенты',
									color: '#FF5733'
								}
							]
						}
					],
					pagination: {
						page: 1,
						limit: 25,
						total: 150,
						totalPages: 6
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getContacts(
		@Query() query: GetContactsQueryDto,
		@Authorized() user: User
	): Promise<GetContactsResponseDto> {
		return await this.getContactsUsecase.execute(user.id, query)
	}
}
