import {
	Controller,
	Delete,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	Param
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

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { SessionResponse } from '../dtos'
import { CloseAllSessionsUsecase } from '../usecase/CloseAllSessions/CloseAllSessions.usecase'
import { CloseSessionUsecase } from '../usecase/CloseSession/CloseSession.usecase'
import { GetAllSessionsUsecase } from '../usecase/GetAllSessions/GetAllSessions.usecase'

@ApiTags('Управление сессиями')
@Controller('session')
export class SessionManagementController {
	public constructor(
		private readonly getAllSessionsUsecase: GetAllSessionsUsecase,
		private readonly closeAllSessionsUsecase: CloseAllSessionsUsecase,
		private readonly closeSessionUsecase: CloseSessionUsecase
	) {}

	@ApiOperation({
		summary: 'Получить активные сессии',
		description: `
**Назначение:** Возвращает список всех активных сессий пользователя.

**Информация о сессиях:**
- Идентификатор и токен
- IP-адрес и время создания
- Геолокация (страна, город)
- Браузер и операционная система

**Особенности:**
- Текущая сессия отображается первой
- Безопасная информация без приватных данных
`
	})
	@ApiOkResponse({
		description: 'Список активных сессий',
		type: [SessionResponse],
		content: {
			'application/json': {
				example: [
					{
						id: '550e8400-e29b-41d4-a716-446655440000',
						ip: '127.0.0.1',
						createdAt: '2024-02-19T12:34:56.789Z',
						country: 'Россия',
						city: 'Москва',
						browser: 'Chrome 122.0.0',
						os: 'Windows 10'
					},
					{
						id: '661f9511-f40c-52e5-b827-557766551111',
						ip: '192.168.1.1',
						createdAt: '2024-02-18T10:20:30.456Z',
						country: 'Россия',
						city: 'Санкт-Петербург',
						browser: 'Firefox 123.0',
						os: 'macOS 14.2'
					}
				]
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	// @ApiSecurity('X-Session-Token')
	@Authorization()
	@Get('active-sessions')
	@HttpCode(HttpStatus.OK)
	public async getActiveSessions(
		@Authorized() user: User,
		@Headers('x-session-token') token: string
	) {
		return this.getAllSessionsUsecase.execute(user, token)
	}

	@ApiOperation({
		summary: 'Завершить все сессии',
		description: `
**Назначение:** Закрывает все активные сессии пользователя, включая текущую.

**Применение:**
- Обеспечение безопасности при подозрении на компрометацию
- Принудительный выход со всех устройств
- Сброс всех активных подключений

**Результат:**
- Инвалидация всех токенов сессий
- Требуется повторная авторизация
`
	})
	@ApiOkResponse({
		description: 'Все сессии успешно завершены',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	// @ApiSecurity('X-Session-Token')
	@Authorization()
	@Delete('active-sessions')
	@HttpCode(HttpStatus.OK)
	public async closeAllSessions(
		@Authorized() user: User,
		@Headers('x-session-token') token: string
	) {
		return this.closeAllSessionsUsecase.execute(user, token)
	}

	@ApiOperation({
		summary: 'Завершить выбранную сессию',
		description: `
**Назначение:** Закрывает конкретную сессию по её идентификатору.

**Применение:**
- Закрытие подозрительной сессии
- Завершение сессии на потерянном устройстве
- Управление активными подключениями

**Особенности:**
- Можно завершить только свои сессии
- Завершение текущей сессии равнозначно выходу
`
	})
	@ApiParam({
		name: 'id',
		description: 'Идентификатор сессии для завершения',
		type: String,
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@ApiOkResponse({
		description: 'Сессия успешно завершена',
		schema: {
			type: 'boolean',
			example: true
		}
	})
	@ApiNotFoundResponse({
		description: 'Сессия не найдена',
		content: {
			'application/json': {
				example: {
					statusCode: 401,
					message: 'Сессия не найдена',
					error: 'Unauthorized'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Delete(':id')
	@HttpCode(HttpStatus.OK)
	public async closeSession(@Param('id') id: string) {
		return this.closeSessionUsecase.execute(id)
	}
}
