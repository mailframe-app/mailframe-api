import { Controller, Get, Query } from '@nestjs/common'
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

import { GetCampaignCalendarQueryDto } from '../dtos/get-campaign-calendar-query.dto'
import {
	CalendarEventItem,
	CalendarSummaryBucket,
	GetCampaignCalendarUseCase
} from '../usecase/GetCampaignCalendar.usecase'

@ApiTags('Кампании / Запуск и планирование')
@Controller('campaigns')
export class GetCampaignCalendarController {
	constructor(
		private readonly getCampaignCalendarUseCase: GetCampaignCalendarUseCase
	) {}

	@Get('calendar')
	@ApiOperation({
		summary: 'Календарь кампаний',
		description:
			'Возвращает список событий кампаний или агрегированную сводку за интервал. Поддерживает два режима: events (подробный список) и summary (агрегированная статистика).'
	})
	@ApiQuery({
		name: 'from',
		required: true,
		description: 'Дата начала периода (ISO 8601)',
		example: '2023-01-01T00:00:00Z'
	})
	@ApiQuery({
		name: 'to',
		required: true,
		description: 'Дата окончания периода (ISO 8601)',
		example: '2023-12-31T23:59:59Z'
	})
	@ApiQuery({
		name: 'tz',
		required: false,
		description: 'IANA таймзона клиента',
		example: 'Europe/Moscow'
	})
	@ApiQuery({
		name: 'statuses',
		required: false,
		description: 'Статусы для фильтрации (через запятую или массив)',
		isArray: true,
		enum: ['DRAFT', 'QUEUED', 'SCHEDULED', 'SENDING', 'SENT', 'CANCELED'],
		example: ['SCHEDULED', 'SENDING', 'SENT']
	})
	@ApiQuery({
		name: 'view',
		required: false,
		description: 'Режим отображения: события или сводка',
		enum: ['events', 'summary'],
		example: 'events'
	})
	@ApiQuery({
		name: 'groupBy',
		required: false,
		description: 'Группировка для режима summary',
		enum: ['day', 'week', 'month'],
		example: 'day'
	})
	@ApiQuery({
		name: 'search',
		required: false,
		description: 'Фильтр по названию кампании'
	})
	@ApiQuery({
		name: 'contactGroupId',
		required: false,
		description: 'Фильтр по группе контактов (UUID)',
		example: '415574a2-7e0b-4b80-80b4-d68fa98c3faa'
	})
	@ApiQuery({
		name: 'templateId',
		required: false,
		description: 'Фильтр по шаблону (UUID)',
		example: '45b440d0-913f-4014-879e-847b0d7de5ca'
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Лимит событий (для view=events)',
		type: Number,
		example: 1000
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Смещение (для view=events)',
		type: Number,
		example: 0
	})
	@ApiResponse({
		status: 200,
		description: 'Данные для календаря',
		content: {
			'application/json': {
				examples: {
					EventsView: {
						summary: 'Режим events',
						value: {
							total: 5,
							items: [
								{
									id: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
									title: 'Рассылка для команды',
									status: 'SCHEDULED',
									eventType: 'scheduled',
									at: '2023-09-15T10:00:00Z'
								},
								{
									id: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
									title: 'Еженедельная рассылка',
									status: 'SENT',
									eventType: 'sent',
									at: '2023-09-10T08:30:00Z'
								}
							]
						}
					},
					SummaryView: {
						summary: 'Режим summary',
						value: {
							buckets: [
								{
									dateKey: '2023-09-10',
									scheduledCount: 2,
									sendingCount: 1,
									sentCount: 3,
									canceledCount: 0,
									total: 6
								},
								{
									dateKey: '2023-09-11',
									scheduledCount: 1,
									sendingCount: 0,
									sentCount: 2,
									canceledCount: 1,
									total: 4
								}
							]
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async calendar(
		@Query() query: GetCampaignCalendarQueryDto,
		@Authorized() user: User
	): Promise<
		| { total: number; items: CalendarEventItem[] }
		| { buckets: CalendarSummaryBucket[] }
	> {
		return this.getCampaignCalendarUseCase.execute(user.id, query)
	}
}
