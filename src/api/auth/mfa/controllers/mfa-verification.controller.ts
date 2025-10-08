import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiExtraModels,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiUnauthorizedResponse,
	getSchemaPath
} from '@nestjs/swagger'

import { ClientIp, UserAgent } from '@/core/decorators'

import { LoginSessionResponse } from '../../../session/dtos'
import { MfaRecoveryRequest, MfaTotpRequest } from '../dtos'
import { VerifyMfaUsecase } from '../usecase/VerifyMfa/VerifyMfa.usecase'

@ApiTags('Двухфакторная аутентификация')
@Controller('auth/mfa')
export class MfaVerificationController {
	public constructor(private readonly verifyMfaUsecase: VerifyMfaUsecase) {}

	@ApiOperation({
		summary: 'Проверить MFA код',
		description: `
**Назначение:** Завершает процесс двухфакторной аутентификации.

**Поддерживаемые методы:**
- TOTP код из приложения аутентификации (6 цифр)
- Код восстановления (формат XXXXX-XXXXX)

**Процесс:**
1. Войдите по email и паролю (получите MFA ticket)
2. Введите TOTP код или код восстановления
3. Получите токен сессии для доступа к API

**Требования:**
- Действительный MFA ticket
- Корректный код аутентификации
`
	})
	@ApiExtraModels(MfaTotpRequest, MfaRecoveryRequest)
	@ApiBody({
		description:
			'Запрос на верификацию MFA с использованием TOTP или кода восстановления',
		schema: {
			anyOf: [
				{ $ref: getSchemaPath(MfaTotpRequest) },
				{ $ref: getSchemaPath(MfaRecoveryRequest) }
			]
		},
		examples: {
			'Проверка TOTP': {
				summary: 'Верификация с использованием TOTP',
				description:
					'Проверка MFA с использованием 6-значного кода из приложения аутентификации',
				value: {
					ticket: 'aca7247545d1333e155cd9bc0d94f9a8f1a49859',
					totpCode: '123456'
				}
			},
			'Проверка кода восстановления': {
				summary: 'Верификация с использованием кода восстановления',
				description:
					'Проверка MFA с использованием одноразового кода восстановления',
				value: {
					ticket: 'aca7247545d1333e155cd9bc0d94f9a8f1a49859',
					recoveryCode: '73e8d-67c78'
				}
			}
		}
	})
	@ApiOkResponse({
		description: 'Успешная верификация MFA, создана сессия пользователя',
		type: LoginSessionResponse,
		content: {
			'application/json': {
				example: {
					id: '550e8400-e29b-41d4-a716-446655440000',
					token: '261527f4958ee90eb3ff34ba59154f468c241b0f026340d38c882d70b1b18eb3d7128c9e7d085e76',
					userId: '08a96e4b-7b23-4e65-a23f-49a6f2e5d8f1'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса или ошибка верификации',
		content: {
			'application/json': {
				examples: {
					'Недействительный Ticket': {
						value: {
							statusCode: 400,
							message: 'Неверный или истекший MFA тикет',
							error: 'Bad Request'
						}
					},
					'Метод TOTP не разрешен': {
						value: {
							statusCode: 400,
							message: 'Метод TOTP не разрешен',
							error: 'Bad Request'
						}
					},
					'Метод восстановления не разрешен': {
						value: {
							statusCode: 400,
							message: 'Метод восстановления не разрешен',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Пользователь или TOTP не найден',
		content: {
			'application/json': {
				examples: {
					'Пользователь не найден': {
						value: {
							statusCode: 404,
							message: 'Пользователь не найден',
							error: 'Not Found'
						}
					},
					'TOTP не активирован': {
						value: {
							statusCode: 404,
							message: 'TOTP не активирован',
							error: 'Not Found'
						}
					}
				}
			}
		}
	})
	@ApiUnauthorizedResponse({
		description: 'Неверный код аутентификации',
		content: {
			'application/json': {
				examples: {
					'Неверный TOTP код': {
						value: {
							statusCode: 401,
							message: 'Неверный код',
							error: 'Unauthorized'
						}
					},
					'Неверный код восстановления': {
						value: {
							statusCode: 401,
							message: 'Неверный код восстановления',
							error: 'Unauthorized'
						}
					}
				}
			}
		}
	})
	@Post('verify')
	@HttpCode(HttpStatus.OK)
	public async verify(
		@Body() dto: MfaTotpRequest | MfaRecoveryRequest,
		@ClientIp() ip: string,
		@UserAgent() userAgent: string
	) {
		return this.verifyMfaUsecase.execute(dto, ip, userAgent)
	}
}
