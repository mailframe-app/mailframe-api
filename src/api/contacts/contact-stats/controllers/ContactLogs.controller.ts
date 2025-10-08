import { Controller, Get, Param, Query } from '@nestjs/common'
import {
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetContactEmailLogsUseCase } from '../usecase/GetContactEmailLogs.usecase'

@ApiTags('Контакты / Статистика почты')
@Controller('contacts')
export class ContactLogsController {
	constructor(private readonly logsUseCase: GetContactEmailLogsUseCase) {}

	@Get(':id/email-logs')
	@ApiOperation({
		summary: 'Логи email по контакту',
		description: `
**Назначение:** Вернуть историю отправок контактa с данными кампаний (для таймлайна в UI).

**Поля элемента:** id, status (PENDING/SENT/FAILED), errorMessage, sentAt, openedAt, clickedAt, campaign{id, name, subject}.

**Как использовать:**
- Построить таблицу логов на странице контакта
- Показать статус доставки и ошибок
- Открывать карточку кампании по клику
		`
	})
	@ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
	@ApiQuery({ name: 'limit', required: false, type: Number, example: 25 })
	@ApiResponse({
		status: 200,
		description: 'Список логов',
		content: {
			'application/json': {
				example: {
					page: 1,
					limit: 25,
					total: 2,
					items: [
						{
							id: 'ccdf1723-4115-4462-8310-50467eae825a',
							status: 'SENT',
							errorMessage: null,
							sentAt: '2025-08-12T15:11:45.000Z',
							openedAt: '2025-08-12T16:05:30.000Z',
							clickedAt: '2025-08-12T16:22:10.000Z',
							campaign: {
								id: '2425f987-...',
								name: 'Новая рассылка',
								subject: 'Тестовая почта'
							}
						}
					]
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async logs(
		@Param('id') id: string,
		@Authorized() user: User,
		@Query('page') page = 1,
		@Query('limit') limit = 25
	) {
		return this.logsUseCase.execute(
			id,
			user.id,
			Number(page),
			Number(limit)
		)
	}
}
