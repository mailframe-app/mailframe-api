import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Patch
} from '@nestjs/common'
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
import { User } from '@/generated/client'

import { ProfileResponse, SuccessResponse, UpdateInfoDto } from '../dtos'
import { ProfileUsecase } from '../usecase/Profile/Profile.usecase'
import { UpdateProfileUsecase } from '../usecase/UpdateProfile/UpdateProfile.usecase'

@ApiTags('Профиль пользователя')
@Controller('profile')
export class ProfileInfoController {
	constructor(
		private readonly profileUsecase: ProfileUsecase,
		private readonly updateProfileUsecase: UpdateProfileUsecase
	) {}

	@ApiOperation({
		summary: 'Получить информацию профиля',
		description: `
**Назначение:** Возвращает детальную информацию о профиле пользователя.

**Данные профиля:**
- Основная информация (id, email, имя, роль)
- Контактные данные (город, организация)
- Настройки интерфейса (тема, часовой пояс)
- Статусы (верификация email, онбординг)

**Использование:**
- Для отображения данных профиля
- Персонализация интерфейса
- Проверка статусов аккаунта
`
	})
	@ApiOkResponse({
		description: 'Данные профиля пользователя',
		type: ProfileResponse,
		content: {
			'application/json': {
				example: {
					id: '550e8400-e29b-41d4-a716-446655440000',
					displayName: 'Иван Иванов',
					email: 'ivan.ivanov@example.com',
					avatar: 'UCSOW2TFUGL34ZWCOZSAHDFU4W',
					role: 'REGULAR',
					city: 'Москва',
					organization: 'ООО "Рога и копыта"',
					birthDate: '1990-01-01',
					isOnboardingCompleted: true,
					theme: 'presetGpnDefault',
					timezone: 'Europe/Moscow',
					isEmailVerified: true
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Get()
	@HttpCode(HttpStatus.OK)
	public async getProfile(@Authorized() user: User) {
		return this.profileUsecase.execute(user)
	}

	@ApiOperation({
		summary: 'Обновить информацию профиля',
		description: `
**Назначение:** Изменяет основную информацию в профиле пользователя.

**Доступные поля:**
- Отображаемое имя
- Город проживания
- Организация
- Дата рождения
- Часовой пояс

**Особенности:**
- Можно обновить одно или несколько полей
- Незаполненные поля остаются без изменений
- Автоматическое уведомление об изменениях

**Результат:**
- Подтверждение обновления
- Список изменённых полей
`
	})
	@ApiOkResponse({
		description: 'Информация профиля обновлена',
		type: SuccessResponse,
		content: {
			'application/json': {
				examples: {
					'Обновление выполнено': {
						value: {
							status: 'success',
							message:
								'Успешно обновлено: отображаемое имя, город'
						}
					},
					'Нет изменений': {
						value: {
							status: 'success',
							message: 'Информация профиля не изменилась'
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				examples: {
					'Длинное имя': {
						value: {
							statusCode: 400,
							message: [
								'displayName must be shorter than or equal to 100 characters'
							],
							error: 'Bad Request'
						}
					},
					'Некорректная дата': {
						value: {
							statusCode: 400,
							message: [
								'birthDate must be a valid ISO 8601 date string'
							],
							error: 'Bad Request'
						}
					},
					'Длинный часовой пояс': {
						value: {
							statusCode: 400,
							message: [
								'timezone must be shorter than or equal to 255 characters'
							],
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Patch()
	async updateProfile(@Authorized() user: User, @Body() dto: UpdateInfoDto) {
		return this.updateProfileUsecase.execute(user.id, dto)
	}
}
