import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiCreatedResponse,
	ApiOperation,
	ApiTags
} from '@nestjs/swagger'

import { ClientIp, UserAgent } from '@/core/decorators'

import { CreateUserRequest, CreateUserResponse } from '../dtos'
import { RegisterUsecase } from '../usecase/Register.usecase'

@ApiTags('Аутентификация')
@Controller('auth')
export class RegistrationController {
	public constructor(private readonly registerUsecase: RegisterUsecase) {}

	@ApiOperation({
		summary: 'Создать новый аккаунт',
		description: `
**Назначение:** Регистрирует нового пользователя в системе и автоматически создает сессию.

**Как это работает:**
1. Валидация email адреса с помощью deep-email-validator
2. Проверка уникальности email в базе данных
3. Санитизация имени пользователя (удаление запрещенных символов и лишних пробелов)
4. Хеширование пароля с помощью argon2
5. Создание записи пользователя в базе данных
6. Автоматическое создание сессии и возврат токена

**Примеры использования:**
\`\`\`javascript
// Базовая регистрация
const userData = {
  name: "Иван Иванов",
  email: "ivan@example.com", 
  password: "mySecurePassword123"
};

const response = await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(userData)
});

const result = await response.json();
// Результат содержит: { id, token, userId }
\`\`\`

**Валидация:**
- ✅ Email проверяется на корректность формата и домена
- ✅ Email должен быть уникальным в системе
- ✅ Пароль: от 8 до 128 символов
- ✅ Имя автоматически очищается от недопустимых символов
- ⚠️ IP адрес и User-Agent записываются для сессии

**Обработка ошибок:**
- **400 Bad Request** - некорректный email или валидация не пройдена
- **409 Conflict** - пользователь с таким email уже существует

**После регистрации:**
- Пользователь автоматически авторизован
- Создается активная сессия с токеном
- Устанавливаются настройки по умолчанию (тема, часовой пояс)
`
	})
	@ApiCreatedResponse({
		description: 'Аккаунт успешно создан',
		type: CreateUserResponse,
		content: {
			'application/json': {
				example: {
					id: '550e8400-e29b-41d4-a716-446655440000',
					token: '261527f4958ee90eb3ff34ba59154f468c241b0f026340d38c882d70b1b18eb3d7128c9e7d085e76',
					userId: '550e8400-e29b-41d4-a716-446655440000'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				examples: {
					'Некорректный email': {
						value: {
							statusCode: 400,
							message: 'Введен некорректный email',
							error: 'Bad Request'
						}
					},
					'Email уже занят': {
						value: {
							statusCode: 409,
							message:
								'Пользователь с таким email уже существует',
							error: 'Conflict'
						}
					},
					'Короткий пароль': {
						value: {
							statusCode: 400,
							message: [
								'Пароль должен содержать не менее 8 символов'
							],
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@Post('register')
	@HttpCode(HttpStatus.OK)
	public async create(
		@Body() dto: CreateUserRequest,
		@ClientIp() ip: string,
		@UserAgent() userAgent: string
	) {
		return this.registerUsecase.execute(dto, ip, userAgent)
	}
}
