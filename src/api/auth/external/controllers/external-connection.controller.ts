import {
	Controller,
	Delete,
	HttpCode,
	HttpStatus,
	Param,
	Post,
	UseGuards
} from '@nestjs/common'
import {
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'
import { randomBytes } from 'crypto'

import { AllowedProvider } from '@/api/oauth/interfaces'
import { OAuthService } from '@/api/oauth/oauth.service'
import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { ProviderGuard } from '@/core/guards'
import type { User } from '@/generated/client'

import { ExternalService } from '../external.service'

@ApiTags('Аутентификация через внешние сервисы')
@Controller('auth/external')
export class ExternalConnectionController {
	public constructor(
		private readonly externalService: ExternalService,
		private readonly oauthService: OAuthService
	) {}

	@ApiOperation({
		summary: 'Получить URL для подключения внешнего аккаунта',
		description: `
**Назначение:** Возвращает URL для подключения внешнего аккаунта к существующему пользователю.

**Процесс:**
1. Выберите провайдера для подключения
2. Перейдите по полученному URL
3. Пройдите авторизацию на стороне провайдера
4. Внешний аккаунт будет привязан к вашему профилю

**Требования:**
- Пользователь должен быть авторизован
- Поддерживаемый провайдер (google, yandex)
`
	})
	@ApiParam({
		name: 'provider',
		description: 'Имя OAuth провайдера',
		enum: ['google', 'yandex'],
		required: true,
		example: 'google'
	})
	@ApiOkResponse({
		description: 'URL для подключения внешнего сервиса',
		content: {
			'application/json': {
				example: {
					url: 'https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=1234567890-abcdefg.apps.googleusercontent.com&redirect_uri=https://example.com/auth/external/callback/google&scope=email+profile&state=eyJhY3Rpb24iOiJjb25uZWN0IiwidXNlcklkIjoiMDhhOTZlNGItN2IyMy00ZTY1LWEyM2YtNDlhNmYyZTVkOGYxIn0='
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiNotFoundResponse({
		description: 'Указанный провайдер не найден или не поддерживается',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message:
						'Провайдер "invalid" не найден или не поддерживается',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Post('connect/:provider')
	@HttpCode(HttpStatus.OK)
	@UseGuards(ProviderGuard)
	public getConnectUrl(
		@Param('provider') provider: AllowedProvider,
		@Authorized() user: User
	) {
		const providerInstance = this.oauthService.findService(provider)

		const state = Buffer.from(
			JSON.stringify({
				action: 'connect',
				userId: user.id,
				timestamp: Date.now(),
				nonce: randomBytes(8).toString('hex')
			})
		).toString('base64')

		return { url: providerInstance.getAuthUrl(state) }
	}

	@ApiOperation({
		summary: 'Отключить внешний аккаунт',
		description: `
**Назначение:** Отключает внешний аккаунт от текущего пользователя.

**Важно:**
- После отключения вход через этот провайдер станет недоступен
- Убедитесь, что у вас есть другие способы входа (пароль, другие провайдеры)

**Требования:**
- Пользователь должен быть авторизован
- Внешний аккаунт должен быть подключен
`
	})
	@ApiParam({
		name: 'provider',
		description: 'Имя OAuth провайдера',
		enum: ['google', 'yandex'],
		required: true,
		example: 'google'
	})
	@ApiOkResponse({
		description: 'Внешний аккаунт успешно отключен',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiNotFoundResponse({
		description:
			'Внешний аккаунт не найден или указанный провайдер не поддерживается',
		content: {
			'application/json': {
				examples: {
					'Провайдер не найден': {
						value: {
							statusCode: 404,
							message:
								'Провайдер "invalid" не найден или не поддерживается',
							error: 'Not Found'
						}
					},
					'Аккаунт не привязан': {
						value: {
							statusCode: 404,
							message: 'External account not found',
							error: 'Not Found'
						}
					}
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@UseGuards(ProviderGuard)
	@Delete(':provider')
	@HttpCode(HttpStatus.OK)
	public async unlink(
		@Param('provider') provider: AllowedProvider,
		@Authorized() user: User
	) {
		return this.externalService.unlink(provider, user)
	}
}
