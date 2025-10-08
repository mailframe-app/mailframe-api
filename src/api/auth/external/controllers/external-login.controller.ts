import {
	BadRequestException,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Post,
	Query,
	Res,
	UseGuards
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
	ApiBadRequestResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiResponse,
	ApiTags
} from '@nestjs/swagger'
import { randomBytes } from 'crypto'
import { Response } from 'express'

import { AllowedProvider } from '@/api/oauth/interfaces'
import { OAuthService } from '@/api/oauth/oauth.service'
import { ClientIp, UserAgent } from '@/core/decorators'
import { ProviderGuard } from '@/core/guards'

import { ExternalService } from '../external.service'

@ApiTags('Аутентификация через внешние сервисы')
@Controller('auth/external')
export class ExternalLoginController {
	public constructor(
		private readonly externalService: ExternalService,
		private readonly oauthService: OAuthService,
		private readonly configService: ConfigService
	) {}

	@ApiOperation({
		summary: 'Получить URL для входа через внешний сервис',
		description: `
**Назначение:** Возвращает URL для авторизации через выбранный OAuth провайдер.

**Процесс:**
1. Выберите провайдера (Google, Yandex)
2. Перейдите по полученному URL
3. Пройдите авторизацию на стороне провайдера
4. Получите токен сессии для доступа к API

**Требования:**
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
		description: 'URL для авторизации через внешний сервис',
		content: {
			'application/json': {
				example: {
					url: 'https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=1234567890-abcdefg.apps.googleusercontent.com&redirect_uri=https://example.com/auth/external/callback/google&scope=email+profile&state=eyJhY3Rpb24iOiJsb2dpbiIsInRpbWVzdGFtcCI6MTcxMzgwMzQyNTc2NCwibm9uY2UiOiJhYmNkZWYxMjM0NTY3OCJ9'
				}
			}
		}
	})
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
	@Post('login/:provider')
	@HttpCode(HttpStatus.OK)
	@UseGuards(ProviderGuard)
	public getLoginUrl(@Param('provider') provider: AllowedProvider) {
		const providerInstance = this.oauthService.findService(provider)

		const stateData = {
			action: 'login',
			timestamp: Date.now(),
			nonce: randomBytes(8).toString('hex')
		}
		const state = Buffer.from(JSON.stringify(stateData)).toString('base64')

		return { url: providerInstance.getAuthUrl(state) }
	}

	@ApiOperation({
		summary: 'Обработка ответа от OAuth провайдера',
		description: `
**Назначение:** Обрабатывает код авторизации от провайдера и выполняет вход или подключение аккаунта.

**Поддерживаемые действия:**
- Вход в систему через внешний аккаунт
- Подключение внешнего аккаунта к существующему профилю

**Результат:**
- При входе: перенаправление с токеном сессии
- При подключении: перенаправление на страницу настроек
- При ошибке: перенаправление на страницу ошибки

**Требования:**
- Действительный код авторизации от провайдера
- Корректное состояние запроса
`
	})
	@ApiParam({
		name: 'provider',
		description: 'Имя OAuth провайдера',
		enum: ['google', 'yandex'],
		required: true,
		example: 'google'
	})
	@ApiQuery({
		name: 'code',
		description: 'Код авторизации от OAuth провайдера',
		required: true,
		example:
			'4/0AeaYSHDh2CsmxPwHMnFcTXlFUNJZRBvgXwvRsb-DPMB0ehfPe9hhNONO-JA'
	})
	@ApiQuery({
		name: 'state',
		description: 'Закодированное состояние запроса в base64',
		required: false,
		example:
			'eyJhY3Rpb24iOiJsb2dpbiIsInRpbWVzdGFtcCI6MTcxMzgwMzQyNTc2NCwibm9uY2UiOiJhYmNkZWYxMjM0NTY3OCJ9'
	})
	@ApiResponse({
		status: 302,
		description:
			'Перенаправление на страницу приложения с токеном авторизации или сообщением об ошибке',
		headers: {
			Location: {
				description: 'URL для перенаправления',
				schema: {
					type: 'string',
					example:
						'https://example.com/auth/callback#token=261527f4958ee90eb3ff34ba59154f468c241b0f026340d38c882d70b1b18eb3d7128c9e7d085e76'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description:
			'Код авторизации не предоставлен или состояние запроса некорректно',
		content: {
			'application/json': {
				examples: {
					'Отсутствует код': {
						value: {
							statusCode: 400,
							message: 'Не предоставлен код',
							error: 'Bad Request'
						}
					},
					'Истекший запрос': {
						value: {
							statusCode: 400,
							message: 'Срок действия запроса истек',
							error: 'Bad Request'
						}
					},
					'Неизвестное состояние': {
						value: {
							statusCode: 400,
							message: 'Неизвестное состояние',
							error: 'Bad Request'
						}
					},
					'Аккаунт уже привязан': {
						value: {
							statusCode: 400,
							message:
								'Этот аккаунт уже привязан к другому пользователю',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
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
	@Get('callback/:provider')
	@UseGuards(ProviderGuard)
	@HttpCode(HttpStatus.OK)
	public async callback(
		@Query('code') code: string,
		@Query('state') state: string,
		@Param('provider') provider: AllowedProvider,
		@ClientIp() ip: string,
		@UserAgent() userAgent: string,
		@Res() res: Response
	) {
		if (!code) throw new BadRequestException('Не предоставлен код')

		const webAppUrl = this.configService.getOrThrow<string>(
			'WEB_APPLICATION_URL'
		)

		const siteUrl = webAppUrl.startsWith('http')
			? webAppUrl
			: `https://${webAppUrl}`

		type StateObject = {
			action: 'connect' | 'login'
			userId?: string
			timestamp: number
			nonce: string
		}

		const parsedState = state
			? (JSON.parse(
					Buffer.from(state, 'base64').toString('utf-8')
				) as StateObject)
			: null

		if (
			!parsedState?.timestamp ||
			Date.now() - parsedState.timestamp > 10 * 60 * 1000
		) {
			throw new BadRequestException('Срок действия запроса истек')
		}

		try {
			if (parsedState?.action === 'connect' && parsedState.userId) {
				await this.externalService.connect(
					provider,
					code,
					parsedState.userId
				)

				return res.redirect(`${siteUrl}/settings/connections`)
			} else if (parsedState?.action === 'login') {
				const result = await this.externalService.login(
					provider,
					code,
					ip,
					userAgent
				)

				return res.redirect(
					`${siteUrl}/auth/callback#token=${result.token}`
				)
			} else {
				throw new BadRequestException('Неизвестное состояние')
			}
		} catch (error: unknown) {
			const message = (error as Error)?.message ?? 'unknown'

			let errorCode = 'unknown'

			if (message.includes('уже привязан')) errorCode = 'already-linked'
			else if (message.includes('почтой')) errorCode = 'email-taken'

			if (parsedState?.action === 'connect') {
				return res.redirect(
					`${siteUrl}/settings/connections?error=${errorCode}`
				)
			}

			return res.redirect(`${siteUrl}/auth/error?code=${errorCode}`)
		}
	}
}
