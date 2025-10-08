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
import { User } from '@/generated/client'

import { SuccessResponse, UpdateOnboardingDto, UpdateThemeDto } from '../dtos'
import { UpdateOnboardingUsecase } from '../usecase/UpdateOnboarding/UpdateOnboarding.usecase'
import { UpdateThemeUsecase } from '../usecase/UpdateTheme/UpdateTheme.usecase'

@ApiTags('Профиль пользователя')
@Controller('profile')
export class ProfileSettingsController {
	constructor(
		private readonly updateOnboardingUsecase: UpdateOnboardingUsecase,
		private readonly updateThemeUsecase: UpdateThemeUsecase
	) {}

	@ApiOperation({
		summary: 'Изменить статус онбординга',
		description: `
**Назначение:** Обновляет статус завершения онбординга.

**Статусы онбординга:**
- true: онбординг завершен, интерфейс знаком
- false: требуется показ обучающих материалов

**Применение:**
- Управление отображением подсказок
- Контроль обучающих элементов
- Персонализация пользовательского опыта

**Результат:**
- Подтверждение изменения статуса
- Сообщение о текущем состоянии
`
	})
	@ApiOkResponse({
		description: 'Статус онбординга обновлен',
		type: SuccessResponse,
		content: {
			'application/json': {
				examples: {
					'Онбординг завершен': {
						value: {
							status: 'success',
							message: 'Онбординг успешно завершен'
						}
					},
					'Статус сброшен': {
						value: {
							status: 'success',
							message: 'Статус онбординга успешно сброшен'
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
				example: {
					statusCode: 400,
					message: ['isCompleted must be a boolean value'],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Patch('onboarding')
	async updateOnboarding(
		@Authorized() user: User,
		@Body() dto: UpdateOnboardingDto
	) {
		return this.updateOnboardingUsecase.execute(user.id, dto.isCompleted)
	}

	@ApiOperation({
		summary: 'Изменить тему интерфейса',
		description: `
**Назначение:** Обновляет тему оформления интерфейса.

**Поддерживаемые темы:**
- Темы из библиотеки CONSTA
- Кастомные темы проекта

**Применение:**
- Персонализация внешнего вида
- Адаптация под предпочтения пользователя
- Соответствие корпоративному стилю

**Результат:**
- Немедленное применение новой темы
- Сохранение выбора для будущих сессий
`
	})
	@ApiOkResponse({
		description: 'Тема интерфейса обновлена',
		type: SuccessResponse,
		content: {
			'application/json': {
				example: {
					status: 'success',
					message: 'Тема успешно обновлена'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiBadRequestResponse({
		description: 'Некорректные данные запроса',
		content: {
			'application/json': {
				example: {
					statusCode: 400,
					message: ['theme should not be empty'],
					error: 'Bad Request'
				}
			}
		}
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Patch('theme')
	@HttpCode(HttpStatus.OK)
	async updateTheme(@Authorized() user: User, @Body() dto: UpdateThemeDto) {
		return this.updateThemeUsecase.execute(user.id, dto.theme)
	}
}
