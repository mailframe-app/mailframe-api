import { Controller, Get, Param } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetContactEmailStatsUseCase } from '../usecase/GetContactEmailStats.usecase'

@ApiTags('Контакты / Статистика почты')
@Controller('contacts')
export class ContactStatsController {
	constructor(private readonly statsUseCase: GetContactEmailStatsUseCase) {}

	@Get(':id/email-stats')
	@ApiOperation({
		summary: 'Статистика email по контакту',
		description: `
**Назначение:** Вернуть агрегированную статистику по всем email-рассылкам, в которых участвовал контакт.

**Что содержит:**
- Общее количество отправленных писем (sentCount)
- Количество ошибок отправки (failedCount)
- Количество открытий (openedCount)
- Количество кликов (clickedCount)
- Флаг отписки (unsubscribed)
- Первая/последняя отправка (firstSentAt/lastSentAt)
- Последние открытие/клик (lastOpenedAt/lastClickedAt)
- Количество кампаний (campaignsCount)

**Как использовать:**
- Отобразить карточку активности контакта (в профиле контакта)
- Понимать вовлеченность (opens/clicks), проверять проблемы доставки (failed)
- Подсказать, когда контакт в последний раз получал/открывал/кликал письма
		`
	})
	@ApiResponse({
		status: 200,
		description: 'Агрегаты по отправкам/открытиям/кликам/ошибкам',
		content: {
			'application/json': {
				example: {
					contactId: '2ef3a861-6736-49a8-9da1-55a9f02c45d4',
					sentCount: 42,
					failedCount: 3,
					openedCount: 18,
					clickedCount: 7,
					unsubscribed: false,
					firstSentAt: '2025-08-01T10:15:00.000Z',
					lastSentAt: '2025-08-12T15:11:45.000Z',
					lastOpenedAt: '2025-08-12T16:05:30.000Z',
					lastClickedAt: '2025-08-12T16:22:10.000Z',
					campaignsCount: 5
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async stats(@Param('id') id: string, @Authorized() user: User) {
		return this.statsUseCase.execute(id, user.id)
	}
}
