import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiConflictResponse,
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
import type { User } from '@/generated/client'

import { EmailVerificationResponse, VerifyEmailResponse } from '../dtos'
import { EmailVerificationUsecase } from '../usecase/EmailVerification.usecase'
import { VerifyEmailUsecase } from '../usecase/VerifyEmail.usecase'

@ApiTags('Управление аккаунтом')
@Controller('account/verification')
export class EmailVerificationController {
	public constructor(
		private readonly emailVerificationUsecase: EmailVerificationUsecase,
		private readonly verifyEmailUsecase: VerifyEmailUsecase
	) {}

	@ApiOperation({
		summary: 'Отправить письмо для подтверждения email',
		description: `
**Назначение:** Отправляет письмо с токеном подтверждения на email адрес пользователя.

**Как работает:**
1. Проверяет текущий статус верификации email пользователя.
2. Если email уже подтвержден, возвращает ошибку ConflictException.
3. Удаляет существующую запись верификации (если есть).
4. Генерирует новый hex токен с помощью randomBytes(64).
5. Устанавливает срок действия токена (1 час от текущего времени).
7. Отправляет письмо с токеном через MailService.
8. Возвращает подтверждение отправки с сообщением.

**Требования:**
- Пользователь должен быть авторизован с действующим токеном сессии.
- Email пользователя не должен быть уже подтвержден.

**Безопасность:**
- Токены автоматически истекают через 1 час.
- Старые токены удаляются при создании новых.
- Используется криптографически стойкий randomBytes для генерации токенов.
`
	})
	@ApiOkResponse({
		description: 'Письмо для подтверждения успешно отправлено',
		type: EmailVerificationResponse,
		content: {
			'application/json': {
				example: {
					success: true,
					message:
						'Письмо для подтверждения отправлено. Проверьте вашу почту.'
				}
			}
		}
	})
	@ApiConflictResponse({
		description: 'Email уже подтвержден',
		content: {
			'application/json': {
				example: {
					statusCode: 409,
					message: 'Эта почта уже подтверждена',
					error: 'Conflict'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post('email/request')
	@HttpCode(HttpStatus.OK)
	public async sendEmailVerification(@Authorized() user: User) {
		return this.emailVerificationUsecase.execute(user)
	}

	@ApiOperation({
		summary: 'Подтвердить email по токену',
		description: `
**Назначение:** Подтверждает email пользователя с помощью токена, полученного в письме.

**Как работает:**
1. Ищет токен в базе данных в таблице emailVerification.
2. Проверяет существование токена.
3. Проверяет срок действия токена (не более 1 часа с момента создания).
4. Обновляет статус верификации на VERIFIED.
5. Обнуляет срок действия токена (expiry = null).
6. Возвращает подтверждение успешной операции с сообщением.

**Требования:**
- Действительный hex токен из письма (128 символов).
- Токен не должен быть истекшим (срок действия 1 час).
- Токен должен существовать в базе данных.

**После успешного подтверждения:**
- Статус верификации email устанавливается в VERIFIED.
- Токен становится недействительным (expiry обнуляется).
- Пользователь получает доступ к функциям, требующим подтвержденного email.
`
	})
	@ApiOkResponse({
		description: 'Email успешно подтвержден',
		type: VerifyEmailResponse,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Почта успешно подтверждена'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Срок действия токена истек',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: 'Срок действия токена истек',
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Токен не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Токен не найден',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiParam({
		name: 'token',
		description: 'Токен подтверждения из письма (hex строка, 128 символов)',
		type: String,
		example:
			'a1b2c3d4e5f67890abcdef1234567890a1b2c3d4e5f67890abcdef1234567890a1b2c3d4e5f67890abcdef1234567890a1b2c3d4e5f67890abcdef1234567890'
	})
	@Post('email/:token')
	@HttpCode(HttpStatus.OK)
	public async verfiyEmail(@Param('token') token: string) {
		return this.verifyEmailUsecase.execute(token)
	}
}
