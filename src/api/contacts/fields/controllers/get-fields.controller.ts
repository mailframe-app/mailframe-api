import { Controller, Get } from '@nestjs/common'
import {
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetContactFieldsResponseDto } from '../dtos'
import { GetContactFieldsUsecase } from '../usecase/GetContactFields/GetContactFields.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class GetFieldsController {
	constructor(
		private readonly getContactFieldsUsecase: GetContactFieldsUsecase
	) {}

	@Get()
	@ApiOperation({
		summary: 'Получение структуры полей контактов',
		description: `
**Назначение:** Возвращает метаданные всех активных полей пользователя для построения таблицы контактов.

**Как это работает:**
1. Проверяет, инициализированы ли поля пользователя (InitializeUserContactFields)
2. Получает все активные поля (isDeleted: false) пользователя из базы
3. Сортирует поля по sortOrder (по порядку отображения)
4. Возвращает только статические метаданные полей

**Что возвращается:**
- Структура таблицы с колонками, их порядком и настройками
- Метаданные для каждого поля (тип, ширина, видимость, сортируемость)
- Опции для SELECT полей в fieldMetadata
- Настройки колонок (ширина, возможность изменения размера)

**Примеры использования:**

1. **Построение таблицы контактов:**
\`\`\`javascript
const response = await fetch('/api/contacts/fields', {
  headers: { 'X-Session-Token': getSessionToken() }
});

const { fields } = await response.json();

// Строим заголовки таблицы
const tableHeaders = fields
  .filter(field => field.isVisible)
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map(field => ({
    key: field.key,
    title: field.name,
    width: field.columnWidth,
    resizable: field.isResizable,
    sortable: field.isSortable
  }));

console.log('Заголовки таблицы:', tableHeaders);
\`\`\`

2. **Получение SELECT опций для фильтров:**
\`\`\`javascript
const { fields } = await response.json();

const selectFields = fields.filter(field => 
  field.fieldType === 'SELECT' && field.fieldMetadata?.options
);

selectFields.forEach(field => {
  console.log(\`Поле \${field.name} имеет опции:\`, field.fieldMetadata.options);
});
\`\`\`

3. **Проверка системных полей:**
\`\`\`javascript
const { fields } = await response.json();

const systemFields = fields.filter(field => field.isSystem);
const customFields = fields.filter(field => !field.isSystem);

console.log(\`Системных полей: \${systemFields.length}\`);
console.log(\`Пользовательских полей: \${customFields.length}\`);
\`\`\`

**Автоматическая инициализация:**
- ✅ Если у пользователя нет полей, автоматически создается базовый набор
- ✅ Базовые поля: Email (обязательное), ФИО, Отдел, Город, Примечание
- ✅ Системные поля (Email, ФИО) нельзя удалить

**Важные особенности:**
- ✅ **Только активные поля:** возвращает только поля с isDeleted: false
- ✅ **Сортировка:** поля отсортированы по sortOrder для правильного отображения
- ✅ **Полные метаданные:** включает все настройки для построения UI
- ✅ **SELECT опции:** fieldMetadata содержит полную структуру опций
- ✅ **Настройки колонок:** ширина, возможность изменения размера и сортировки

\`\`\`

**Применение:** Основа для отображения таблицы контактов с правильной структурой колонок и фильтров.
`
	})
	@ApiOkResponse({
		description: 'Структура полей успешно получена',
		type: GetContactFieldsResponseDto,
		content: {
			'application/json': {
				example: {
					fields: [
						{
							id: 'f3a2f8e9-af29-472e-ac20-391bb657621d',
							key: 'email',
							name: 'Email',
							fieldType: 'EMAIL',
							isRequired: true,
							isSystem: true,
							isVisible: true,
							sortOrder: 0,
							columnWidth: 200,
							isResizable: true,
							isSortable: true,
							fieldMetadata: null
						},
						{
							id: 'status-field-id',
							key: 'clientStatus',
							name: 'Статус клиента',
							fieldType: 'SELECT',
							isRequired: false,
							isSystem: false,
							isVisible: true,
							sortOrder: 4,
							columnWidth: 140,
							isResizable: true,
							isSortable: true,
							fieldMetadata: {
								options: [
									{ value: 'lead', label: 'Лид' },
									{ value: 'client', label: 'Клиент' }
								]
							}
						}
					]
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getContactFields(
		@Authorized() user: User
	): Promise<GetContactFieldsResponseDto> {
		return await this.getContactFieldsUsecase.execute(user.id)
	}
}
