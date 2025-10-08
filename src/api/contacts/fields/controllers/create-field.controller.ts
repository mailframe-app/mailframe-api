import { Body, Controller, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { CreateFieldDto, CreateFieldResponseDto } from '../dtos'
import { CreateCustomFieldUsecase } from '../usecase/CreateCustomField/CreateCustomField.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class CreateFieldController {
	constructor(
		private readonly createCustomFieldUsecase: CreateCustomFieldUsecase
	) {}

	@Post()
	@ApiOperation({
		summary: 'Создание пользовательского поля',
		description: `
**Назначение:** Создает новое пользовательское поле для контактов.

**Как это работает:**
1. Проверяет уникальность ключа поля среди активных полей пользователя
2. Получает максимальный sortOrder и ставит новое поле в конец списка  
3. Создает поле с автоматическими значениями по умолчанию
4. Возвращает полную информацию о созданном поле

**Основные типы полей:**
- \`TEXT\` - обычное текстовое поле
- \`TEXTAREA\` - многострочное текстовое поле
- \`EMAIL\` - поле для email адресов
- \`PHONE\` - поле для телефонных номеров
- \`SELECT\` - выпадающий список с опциями
- \`DATE\` - поле для дат
- \`NUMBER\` - числовое поле

**Примеры использования:**

1. **Создание SELECT поля:**
\`\`\`javascript
const newSelectField = {
  name: "Статус клиента",
  key: "clientStatus", 
  fieldType: "SELECT",
  isRequired: false,
  isVisible: true,
  columnWidth: 140,
  fieldMetadata: {
    options: [
      { value: "lead", label: "Лид" },
      { value: "client", label: "Клиент" },
      { value: "partner", label: "Партнер" }
    ],
    allowMultiple: false
  }
};

const response = await fetch('/api/contacts/fields', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Token': getSessionToken()
  },
  body: JSON.stringify(newSelectField)
});
\`\`\`

2. **Создание обычного текстового поля:**
\`\`\`javascript
const newTextField = {
  name: "Должность",
  key: "position",
  fieldType: "TEXT",
  isRequired: false,
  columnWidth: 150
};
\`\`\`

3. **Создание поля с отключенными подсказками:**
\`\`\`javascript
const newPrivateField = {
  name: "Конфиденциальные заметки",
  key: "privateNotes",
  fieldType: "TEXTAREA",
  fieldMetadata: {
    disableSuggestions: true
  }
};
\`\`\`

**Автоматические значения по умолчанию:**
- ✅ **isSystem:** всегда false для пользовательских полей
- ✅ **sortOrder:** автоматически ставится в конец списка (nextSortOrder)
- ✅ **isRequired:** по умолчанию false
- ✅ **isVisible:** по умолчанию true  
- ✅ **columnWidth:** по умолчанию 150px

**Валидация и проверки:**
- ✅ Ключ поля должен быть уникальным среди активных полей пользователя
- ✅ Имя и ключ автоматически обрезаются от лишних пробелов (.trim())
- ✅ Для SELECT полей fieldMetadata.options обязательно

**Обработка ошибок:**
- **409 Conflict** - поле с таким ключом уже существует
- **400 Bad Request** - ошибки валидации данных (неправильный ключ поля)

**Применение:** Создание пользовательских полей для хранения специфичной для бизнеса информации о контактах.
`
	})
	@ApiCreatedResponse({
		description: 'Поле успешно создано',
		type: CreateFieldResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Поле успешно создано',
					field: {
						id: 'field-uuid-456',
						name: 'Статус клиента',
						key: 'clientStatus',
						fieldType: 'SELECT',
						isRequired: false,
						isVisible: true,
						sortOrder: 6,
						columnWidth: 150,
						isSystem: false,
						fieldMetadata: {
							options: [
								{ value: 'lead', label: 'Лид' },
								{ value: 'client', label: 'Клиент' },
								{ value: 'partner', label: 'Партнер' }
							],
							allowMultiple: false
						}
					}
				}
			}
		}
	})
	@ApiConflictResponse({
		description: 'Поле с таким ключом уже существует',
		content: {
			'application/json': {
				example: {
					message: "Поле с ключом 'clientStatus' уже существует",
					statusCode: 409
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации данных',
		content: {
			'application/json': {
				example: {
					message: [
						'Ключ поля может содержать только латинские буквы, цифры и подчеркивания'
					],
					error: 'Bad Request',
					statusCode: 400
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async createField(
		@Body() createFieldDto: CreateFieldDto,
		@Authorized() user: User
	): Promise<CreateFieldResponseDto> {
		return await this.createCustomFieldUsecase.execute(
			user.id,
			createFieldDto
		)
	}
}
