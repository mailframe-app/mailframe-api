import { Controller, Get, Query } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiOkResponse,
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetSummaryQueryDto } from '../dtos/get-summary-query.dto'
import { GetSummaryResponseDto } from '../dtos/get-summary-response.dto'
import { GetSummaryUseCase, SummaryResult } from '../usecase/GetSummary.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class SummaryController {
	constructor(private readonly useCase: GetSummaryUseCase) {}

	@Get('summary')
	@ApiOperation({
		summary: 'Сводка KPI за период',
		description: `
**Назначение:** Предоставляет агрегированные ключевые показатели эффективности (KPI) по всем кампаниям пользователя за выбранный период.

**Что содержит:**
- **totals**: 
  - recipients: общее количество получателей
  - sent: количество успешно отправленных писем
  - failed: количество неуспешных отправок
  - opens: количество открытий
  - clicks: количество кликов
  - unsubs: количество отписок
  - campaigns: количество кампаний в периоде
  - contactsTotal: общее количество контактов пользователя
  - campaignsTotal: общее количество кампаний пользователя

- **rates**: 
  - deliveryRate: доставляемость (sent / recipients)
  - openRate: процент открытий (opens / sent)
  - ctr: процент кликов (clicks / sent)
  - clickToOpen: процент кликов от открытий (clicks / opens)
  - unsubRate: процент отписок (unsubs / sent)
  - failRate: процент ошибок доставки (failed / recipients)

**Как использовать:**
1. Сводка за последние 30 дней (по умолчанию):
\`\`\`javascript
fetch('/api/analytics/summary')
  .then(response => response.json())
  .then(data => {
    console.log('Доставляемость:', data.rates.deliveryRate * 100 + '%');
    console.log('Open Rate:', data.rates.openRate * 100 + '%');
    console.log('CTR:', data.rates.ctr * 100 + '%');
  });
\`\`\`

2. Сводка за выбранный период (UTC):
\`\`\`javascript
const params = new URLSearchParams({
  from: '2023-01-01T00:00:00.000Z',
  to:   '2023-01-31T23:59:59.999Z'
})
fetch('/api/analytics/summary?' + params.toString())
\`\`\`

**Примечания:**
- Даты в ISO-8601 (UTC). Если параметры не заданы, берётся период последних 30 дней.
- Максимальная длительность периода — 180 дней (при превышении вернётся 400).
- Отписки агрегируются по кампаниям, отправленным в периоде (точного времени отписки в схеме нет).
- Все коэффициенты представлены в десятичном формате от 0 до 1 (умножьте на 100 для получения процентов).
		`
	})
	@ApiQuery({
		name: 'from',
		required: false,
		description:
			'Начало периода (ISO-8601, UTC). По умолчанию: текущая дата минус 30 дней',
		example: '2023-01-01T00:00:00.000Z'
	})
	@ApiQuery({
		name: 'to',
		required: false,
		description:
			'Конец периода (ISO-8601, UTC). По умолчанию: текущая дата и время',
		example: '2023-01-31T23:59:59.999Z'
	})
	@ApiQuery({
		name: 'tz',
		required: false,
		description:
			'Часовой пояс для фронта (агрегации выполняются в UTC). Не влияет на расчеты.',
		example: 'Europe/Moscow'
	})
	@ApiOkResponse({
		description: 'Сводка KPI успешно получена',
		type: GetSummaryResponseDto,
		content: {
			'application/json': {
				examples: {
					'Успешная кампания': {
						summary:
							'Пример для успешной кампании с высокими показателями',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							totals: {
								recipients: 10000,
								sent: 9800,
								failed: 200,
								opens: 5880,
								clicks: 2940,
								unsubs: 98,
								campaigns: 5,
								contactsTotal: 15000,
								campaignsTotal: 42
							},
							rates: {
								deliveryRate: 0.98,
								openRate: 0.6,
								ctr: 0.3,
								clickToOpen: 0.5,
								unsubRate: 0.01,
								failRate: 0.02
							}
						}
					},
					'Проблемная кампания': {
						summary: 'Пример для кампании с низкими показателями',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							totals: {
								recipients: 10000,
								sent: 8000,
								failed: 2000,
								opens: 1600,
								clicks: 400,
								unsubs: 400,
								campaigns: 5,
								contactsTotal: 15000,
								campaignsTotal: 42
							},
							rates: {
								deliveryRate: 0.8,
								openRate: 0.2,
								ctr: 0.05,
								clickToOpen: 0.25,
								unsubRate: 0.05,
								failRate: 0.2
							}
						}
					},
					'Пустой период': {
						summary: 'Пример для периода без кампаний',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							totals: {
								recipients: 0,
								sent: 0,
								failed: 0,
								opens: 0,
								clicks: 0,
								unsubs: 0,
								campaigns: 0,
								contactsTotal: 15000,
								campaignsTotal: 42
							},
							rates: {
								deliveryRate: 0,
								openRate: 0,
								ctr: 0,
								clickToOpen: 0,
								unsubRate: 0,
								failRate: 0
							}
						}
					}
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибки валидации параметров',
		content: {
			'application/json': {
				examples: {
					'Неверный формат даты': {
						summary: 'Неверный формат даты',
						value: {
							statusCode: 400,
							message:
								'Invalid date format. Please use ISO-8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)',
							error: 'Bad Request'
						}
					},
					'Период слишком большой': {
						summary: 'Период превышает 180 дней',
						value: {
							statusCode: 400,
							message: 'Range too large (max 180 days)',
							error: 'Bad Request'
						}
					},
					'Неверный порядок дат': {
						summary: 'Дата начала позже даты окончания',
						value: {
							statusCode: 400,
							message: 'from must be <= to',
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
	async getSummary(
		@Query() query: GetSummaryQueryDto,
		@Authorized() user: User
	): Promise<SummaryResult> {
		return this.useCase.execute({ userId: user.id, ...query })
	}
}
