import {
	Body,
	Controller,
	Headers,
	HttpCode,
	HttpStatus,
	Post
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiExtraModels,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, ClientIp, UserAgent } from '@/core/decorators'

import { LoginMfaResponse, LoginRequest, LoginSessionResponse } from '../dtos'
import { LoginUsecase } from '../usecase/login/login.usecase'
import { LogoutUsecase } from '../usecase/logout/logout.usecase'

@ApiTags('Аутентификация')
@Controller('session')
export class AuthenticationController {
	public constructor(
		private readonly loginUsecase: LoginUsecase,
		private readonly logoutUsecase: LogoutUsecase
	) {}

	@ApiOperation({
		summary: 'Авторизация пользователя',
		description: `
**Назначение:** Выполняет вход в аккаунт по email и паролю с поддержкой двухфакторной аутентификации.

**Как это работает:**
1. Поиск пользователя по email в базе данных
2. Проверка, не заблокирован ли аккаунт
3. Валидация пароля с помощью argon2.verify()
4. Проверка настроек MFA (многофакторная аутентификация)
5. Возврат сессии или MFA ticket в зависимости от настроек

**Примеры использования:**
\`\`\`javascript
// Обычный логин
const loginData = {
  email: "user@example.com",
  password: "myPassword123"
};

const response = await fetch('/api/session/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(loginData)
});

const result = await response.json();

// Если MFA не настроена - получаем сессию:
// { id, token, userId }

// Если MFA включена - получаем ticket:
// { ticket, allowedMethods: ['Totp', 'Recovery'], userId }
\`\`\`

**Результаты:**
- **Без MFA:** Информация о сессии с токеном доступа
- **С MFA:** MFA ticket для прохождения двухфакторной аутентификации

**Валидация:**
- ✅ Email и пароль проверяются на корректность
- ✅ Аккаунт не должен быть заблокирован
- ✅ Пароль проверяется против хеша в базе данных
- ⚠️ Аккаунты через OAuth (Google/Yandex) не могут использовать пароль

**Обработка ошибок:**
- **404 Not Found** - неверный логин или пароль
- **401 Unauthorized** - аккаунт заблокирован
- **400 Bad Request** - аккаунт создан через OAuth провайдера

**После успешного входа:**
- Обновляется время последнего входа (lastLoginAt)
- Создается активная сессия в Redis
- При MFA требуется дополнительная верификация
`
	})
	@ApiExtraModels(LoginSessionResponse, LoginMfaResponse)
	@ApiOkResponse({
		description: 'Успешная авторизация',
		content: {
			'application/json': {
				examples: {
					'Сессия (без MFA)': {
						summary: 'Успешная авторизация без MFA',
						value: {
							id: '550e8400-e29b-41d4-a716-446655440000',
							token: '261527f4958ee90eb3ff34ba59154f468c241b0f026340d38c882d70b1b18eb3d7128c9e7d085e76',
							userId: '08a96e4b-7b23-4e65-a23f-49a6f2e5d8f1'
						}
					},
					'MFA требуется': {
						summary: 'Требуется двухфакторная аутентификация',
						value: {
							ticket: 'bff74763b7697eb38664d28a41937a2887648a2f',
							allowedMethods: ['Totp', 'Recovery'],
							userId: '84ac0c40-dc6e-4df0-b7bf-9df220fd994a'
						}
					}
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные или ошибки аутентификации',
		content: {
			'application/json': {
				examples: {
					'Неверный email': {
						value: {
							statusCode: 400,
							message: ['Некорректный формат электронной почты'],
							error: 'Bad Request'
						}
					},
					'Неверные данные': {
						value: {
							statusCode: 404,
							message: 'Неверный логин или пароль',
							error: 'Not Found'
						}
					},
					'Аккаунт заблокирован': {
						value: {
							statusCode: 401,
							message: 'Аккаунт заблокирован.',
							error: 'Unauthorized'
						}
					},
					'Внешний провайдер': {
						value: {
							statusCode: 400,
							message:
								'Этот аккаунт зарегистрирован через внешний провайдер (Google или Yandex)',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@Post('login')
	@HttpCode(HttpStatus.OK)
	public async login(
		@Body() dto: LoginRequest,
		@ClientIp() ip: string,
		@UserAgent() userAgent: string
	) {
		return this.loginUsecase.execute(dto, ip, userAgent)
	}

	@ApiOperation({
		summary: 'Выход из системы',
		description: `
**Назначение:** Завершает текущую сессию пользователя.

**Процесс:**
- Валидация токена сессии
- Удаление сессии
- Инвалидация токена

**Результат:**
- Подтверждение завершения сессии
`
	})
	@ApiOkResponse({
		description: 'Сессия успешно завершена',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post('logout')
	@HttpCode(HttpStatus.OK)
	public async logout(@Headers('x-session-token') token: string) {
		return this.logoutUsecase.execute(token)
	}
}
