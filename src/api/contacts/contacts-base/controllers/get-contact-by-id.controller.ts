import { Controller, Get, Param } from '@nestjs/common'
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

import { ContactResponseDto } from '../dtos'
import { GetContactByIdUsecase } from '../usecase/GetContactById/GetContactById.usecase'

@ApiTags('Контакты / Базовые действия')
@Controller('contacts')
@ApiExtraModels(ContactResponseDto)
export class GetContactByIdController {
	constructor(
		private readonly getContactByIdUsecase: GetContactByIdUsecase
	) {}

	@Get(':id')
	@ApiOperation({
		summary: 'Получение контакта по ID',
		description: `
**Назначение:** Возвращает детальную информацию о конкретном контакте по его уникальному идентификатору.

**Как использовать:**

1. **Получение контакта для просмотра:**
\`\`\`javascript
const contactId = 'cuid_1234567890abcdef';

fetch('/api/contacts/' + contactId)
  .then(response => response.json())
  .then(contact => {
    console.log('Email:', contact.email);
    console.log('Статус:', contact.status);
    console.log('Группы:', contact.groups);
    
    // Кастомные поля доступны напрямую
    console.log('ФИО:', contact.fields.find(f => f.fieldKey === 'fullName')?.value);
  });
\`\`\`

2. **Получение для редактирования (заполнение формы):**
\`\`\`javascript
async function loadContactForEdit(contactId) {
  const contact = await fetch('/api/contacts/' + contactId).then(r => r.json());
  
  // Заполнение формы основными полями
  document.getElementById('email').value = contact.email;
  document.getElementById('status').value = contact.status;
  
  // Заполнение кастомных полей
  contact.fields.forEach(field => {
    const input = document.getElementById(field.fieldKey);
    if (input) {
      input.value = field.value || '';
    }
  });
  
  // Установка выбранных групп
  const selectedGroupIds = contact.groups.map(g => g.id);
  // ... логика выбора групп в UI
}
\`\`\`

3. **Использование для аналитики:**
\`\`\`javascript
fetch('/api/contacts/' + contactId)
  .then(response => response.json())
  .then(contact => {
    console.log('Рейтинг вовлеченности:', contact.engagementScore);
    console.log('Последняя активность:', contact.lastActivityAt);
    console.log('Дата создания:', contact.createdAt);
  });
\`\`\`

**Структура ответа для фронтенда:**
- **Системные поля:** id, email, status, engagementScore, lastActivityAt, createdAt, updatedAt
- **Массив fields:** все кастомные поля с метаданными (fieldKey, fieldName, fieldType, value)
- **Массив groups:** все группы контакта с id, name, color

**Важные особенности:**
- ✅ Возвращает только активные (не удаленные) контакты
- ✅ Проверяет принадлежность контакта текущему пользователю
- ✅ Включает все кастомные поля, даже с пустыми значениями
- ✅ Поля сортируются по порядку, заданному в настройках

**Обработка ошибок:**
- **404 Not Found** - Контакт с указанным ID не найден или был удален
- **401 Unauthorized** - Неавторизованный пользователь

**Применение:** Используйте для отображения карточки контакта, заполнения форм редактирования, получения данных для аналитики.
`
	})
	@ApiParam({
		name: 'id',
		description: 'Уникальный идентификатор контакта',
		type: String,
		example: 'cuid_1234567890abcdef'
	})
	@ApiOkResponse({
		description: 'Контакт успешно получен',
		type: ContactResponseDto,
		content: {
			'application/json': {
				example: {
					id: 'cuid_1234567890abcdef',
					email: 'ivan.ivanov@example.com',
					status: 'ACTIVE',
					engagementScore: 150,
					lastActivityAt: '2024-06-15T14:30:00.000Z',
					createdAt: '2024-06-15T10:30:45.123Z',
					updatedAt: '2024-06-15T15:45:30.789Z',
					fields: [
						{
							fieldKey: 'email',
							fieldName: 'Email',
							fieldType: 'EMAIL',
							value: 'ivan.ivanov@example.com'
						},
						{
							fieldKey: 'fullName',
							fieldName: 'ФИО',
							fieldType: 'TEXT',
							value: 'Иван Иванов'
						},
						{
							fieldKey: 'city',
							fieldName: 'Город',
							fieldType: 'TEXT',
							value: 'Москва'
						},
						{
							fieldKey: 'phone',
							fieldName: 'Телефон',
							fieldType: 'TEXT',
							value: '+7 (999) 123-45-67'
						},
						{
							fieldKey: 'birthDate',
							fieldName: 'Дата рождения',
							fieldType: 'DATE',
							value: '1990-01-15'
						}
					],
					groups: [
						{
							id: 'uuid-group-1',
							name: 'VIP Клиенты',
							color: '#FF5733'
						},
						{
							id: 'uuid-group-2',
							name: 'Подписчики рассылки',
							color: '#33FF57'
						}
					]
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Контакт не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Контакт не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getContactById(
		@Param('id') contactId: string,
		@Authorized() user: User
	): Promise<ContactResponseDto> {
		return await this.getContactByIdUsecase.execute(user.id, contactId)
	}
}
