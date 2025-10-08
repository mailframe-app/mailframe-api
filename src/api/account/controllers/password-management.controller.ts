import { Body, Controller, HttpCode, HttpStatus, Patch } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { ChangePasswordRequest, ChangePasswordResponse } from '../dtos'
import { ChangePasswordUsecase } from '../usecase/ChangePassword.usecase'

@ApiTags('Управление аккаунтом')
@Controller('account/password')
export class PasswordManagementController {
	public constructor(
		private readonly changePasswordUsecase: ChangePasswordUsecase
	) {}

	@ApiOperation({
		summary: 'Изменить пароль пользователя',
		description: `
**Назначение:** Позволяет авторизованному пользователю безопасно изменить свой пароль с проверкой текущего пароля.

**Как работает:**
1. Валидирует входные данные DTO (минимум 6 символов, максимум 128 символов).
2. Получает текущий хеш пароля пользователя из базы данных.
3. Проверяет корректность введенного текущего пароля с помощью argon2.verify().
4. Хеширует новый пароль с использованием алгоритма argon2.
5. Обновляет хеш пароля в базе данных.
6. Возвращает объект с success: true и сообщением об успешном изменении.

**Требования к входным данным:**
- \`currentPassword\` - текущий пароль пользователя (строка, 8-128 символов).
- \`newPassword\` - новый пароль (строка, 8-128 символов).

**Требования к паролю:**
- Минимум 8 символов в длину.
- Максимум 128 символов в длину.
- Должен быть непустой строкой.

**Безопасность:**
- Все пароли хранятся в хешированном виде с использованием argon2.
- Текущий пароль обязательно проверяется перед изменением.
- Текущие активные сессии пользователя остаются активными после смены пароля.

**Поведение после изменения:**
- Пользователь остается авторизованным в текущей сессии.
- Все остальные активные сессии пользователя продолжают работать.
`
	})
	@ApiOkResponse({
		description: 'Пароль успешно изменен',
		type: ChangePasswordResponse,
		content: {
			'application/json': {
				example: {
					success: true,
					message: 'Пароль успешно изменен'
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description:
			'Ошибка валидации: неверный текущий пароль или некорректные входные данные',
		content: {
			'application/json': {
				examples: {
					'Неверный текущий пароль': {
						value: {
							statusCode: 400,
							message: 'Неверный текущий пароль',
							error: 'Bad Request'
						}
					},
					'Короткий пароль': {
						value: {
							statusCode: 400,
							message: [
								'Новый пароль должен содержать не менее 8 символов'
							],
							error: 'Bad Request'
						}
					},
					'Длинный пароль': {
						value: {
							statusCode: 400,
							message: [
								'Новый пароль должен содержать не более 128 символов'
							],
							error: 'Bad Request'
						}
					},
					'Пустые поля': {
						value: {
							statusCode: 400,
							message: [
								'Текущий пароль не может быть пустым',
								'Новый пароль не может быть пустым'
							],
							error: 'Bad Request'
						}
					},
					'Неверный тип данных': {
						value: {
							statusCode: 400,
							message: [
								'Текущий пароль должен быть строкой',
								'Новый пароль должен быть строкой'
							],
							error: 'Bad Request'
						}
					},
					'Не удалось получить пароль': {
						value: {
							statusCode: 400,
							message:
								'Не удалось получить текущий пароль пользователя',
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
	@Patch('change')
	@HttpCode(HttpStatus.OK)
	public async changePassword(
		@Authorized() user: User,
		@Body() dto: ChangePasswordRequest
	) {
		return this.changePasswordUsecase.execute(user, dto)
	}
}
