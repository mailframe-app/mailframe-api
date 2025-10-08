import {
	Body,
	Controller,
	Delete,
	HttpCode,
	HttpStatus,
	Post,
	Put
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import {
	TotpDisableRequest,
	TotpEnableRequest,
	TotpGenerateSecretResponse
} from '../dtos'
import { DisableTotpUsecase } from '../usecase/DisableTotp/DisableTotp.usecase'
import { EnableTotpUsecase } from '../usecase/EnableTotp/EnableTotp.usecase'
import { GenerateTotpSecretUsecase } from '../usecase/GenerateTotpSecret/GenerateTotpSecret.usecase'

@ApiTags('Двухфакторная аутентификация')
@Controller('auth/mfa/totp')
export class TotpController {
	public constructor(
		private readonly enableTotpUsecase: EnableTotpUsecase,
		private readonly generateTotpSecretUsecase: GenerateTotpSecretUsecase,
		private readonly disableTotpUsecase: DisableTotpUsecase
	) {}

	@ApiOperation({
		summary: 'Сгенерировать секрет TOTP',
		description: `
**Назначение:** Генерирует секретный ключ для настройки двухфакторной аутентификации.

**Возвращаемые данные:**
- QR-код для быстрой настройки приложения аутентификации
- Текстовый секретный ключ для ручного ввода

**Следующие шаги:**
1. Добавьте ключ в приложение аутентификации
2. Получите код из приложения
3. Подтвердите активацию через эндпоинт включения TOTP

**Требования:**
- Пользователь должен быть авторизован
`
	})
	@ApiOkResponse({
		description: 'Сгенерированный секретный ключ TOTP и QR-код',
		type: TotpGenerateSecretResponse,
		content: {
			'application/json': {
				example: {
					qrCodeUrl:
						'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMQ...',
					secret: 'JBSWY3DPEHPK3PXP'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post()
	@HttpCode(HttpStatus.OK)
	public async totpGenerateSecret(@Authorized() user: User) {
		return this.generateTotpSecretUsecase.execute(user)
	}

	@ApiOperation({
		summary: 'Включить TOTP 2FA',
		description: `
**Назначение:** Активирует двухфакторную аутентификацию с использованием TOTP.

**Процесс:**
1. Получите секретный ключ через эндпоинт генерации секрета
2. Настройте приложение аутентификации (Google Authenticator, Authy и т.д.)
3. Введите текущий код из приложения для подтверждения

**Требования:**
- Пользователь должен быть авторизован
- Корректный секрет TOTP и код подтверждения
`
	})
	@ApiOkResponse({
		description: 'TOTP двухфакторная аутентификация успешно включена',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса или неверный PIN-код',
		content: {
			'application/json': {
				examples: {
					'Неверный PIN': {
						value: {
							statusCode: 400,
							message: 'Неверный код',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Put()
	@HttpCode(HttpStatus.OK)
	public async totpEnable(
		@Authorized() user: User,
		@Body() dto: TotpEnableRequest
	) {
		return this.enableTotpUsecase.execute(user, dto)
	}

	@ApiOperation({
		summary: 'Отключить TOTP 2FA',
		description: `
**Назначение:** Отключает двухфакторную аутентификацию для аккаунта.

**Безопасность:**
- Требуется подтверждение паролем
- Все коды восстановления будут удалены
- После отключения вход будет требовать только email и пароль

**Требования:**
- Пользователь должен быть авторизован
- TOTP должен быть включен
- Корректный пароль пользователя
`
	})
	@ApiOkResponse({
		description: 'TOTP двухфакторная аутентификация успешно отключена',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса или неверный пароль',
		content: {
			'application/json': {
				examples: {
					'Неверный пароль': {
						value: {
							statusCode: 400,
							message: 'Неверный пароль',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'TOTP не включен',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'У вас не включён TOTP',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Delete()
	@HttpCode(HttpStatus.OK)
	public async totpDisable(
		@Authorized() user: User,
		@Body() dto: TotpDisableRequest
	) {
		return this.disableTotpUsecase.execute(user, dto)
	}
}
