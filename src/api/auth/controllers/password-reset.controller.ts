import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiTags
} from '@nestjs/swagger'

import {
	PasswordResetRequest,
	PasswordResetResponse,
	SendPasswordResetRequest,
	SendPasswordResetResponse
} from '../dtos'
import { PasswordResetUsecase } from '../usecase/PasswordReset.usecase'
import { RequestPasswordResetUsecase } from '../usecase/RequestPasswordReset.usecase'

@ApiTags('Аутентификация')
@Controller('auth/password-reset')
export class PasswordResetController {
	public constructor(
		private readonly requestPasswordResetUsecase: RequestPasswordResetUsecase,
		private readonly passwordResetUsecase: PasswordResetUsecase
	) {}

	@ApiOperation({
		summary: 'Запросить сброс пароля',
		description: `
**Назначение:** Отправляет письмо со ссылкой для сброса пароля на указанный email.

**Процесс:**
1. Проверка существования пользователя с указанным email
2. Генерация токена сброса пароля (действует 1 час)
3. Отправка email со ссылкой для сброса

**Требования:**
- Действующий email адрес зарегистрированного пользователя
`
	})
	@ApiOkResponse({
		description: 'Письмо для сброса пароля успешно отправлено',
		type: SendPasswordResetResponse,
		content: {
			'application/json': {
				example: {
					success: true,
					message:
						'Письмо для сброса пароля отправлено. Проверьте вашу почту.'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректный email или пользователь не найден',
		content: {
			'application/json': {
				examples: {
					'Некорректный формат email': {
						value: {
							statusCode: 400,
							message: ['Некорректный формат электронной почты'],
							error: 'Bad Request'
						}
					},
					'Пользователь не найден': {
						value: {
							statusCode: 404,
							message: 'Пользователь с таким email не найден.',
							error: 'Not Found'
						}
					}
				}
			}
		}
	})
	@Post('request')
	@HttpCode(HttpStatus.OK)
	public async sendPasswordReset(@Body() dto: SendPasswordResetRequest) {
		return this.requestPasswordResetUsecase.execute(dto)
	}

	@ApiOperation({
		summary: 'Сбросить пароль',
		description: `
**Назначение:** Устанавливает новый пароль по токену из письма для сброса.

**Процесс:**
1. Проверка валидности и срока действия токена
2. Установка нового пароля
3. Инвалидация использованного токена

**Требования:**
- Действительный токен из письма
- Новый пароль от 8 до 128 символов
`
	})
	@ApiOkResponse({
		description: 'Пароль успешно сброшен',
		type: PasswordResetResponse,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Пароль успешно изменен.'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Некорректный новый пароль или токен истек',
		content: {
			'application/json': {
				examples: {
					'Короткий пароль': {
						value: {
							statusCode: 400,
							message: [
								'Пароль должен содержать не менее 8 символов'
							],
							error: 'Bad Request'
						}
					},
					'Токен истек': {
						value: {
							statusCode: 400,
							message: 'Срок действия ссылки истек.',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Токен сброса пароля не найден',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message: 'Ссылка для сброса пароля недействительна.',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiParam({
		name: 'token',
		description: 'Токен сброса пароля из письма',
		type: String
	})
	@Patch(':token')
	@HttpCode(HttpStatus.OK)
	public async passwordReset(
		@Param('token') token: string,
		@Body() dto: PasswordResetRequest
	) {
		return this.passwordResetUsecase.execute(token, dto)
	}
}
