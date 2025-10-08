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

import { GetFunnelQueryDto } from '../dtos/get-funnel-query.dto'
import { GetFunnelResponseDto } from '../dtos/get-funnel-response.dto'
import { FunnelResult, GetFunnelUseCase } from '../usecase/GetFunnel.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class FunnelController {
	constructor(private readonly useCase: GetFunnelUseCase) {}

	@Get('funnel')
	@ApiOperation({
		summary: 'Воронка за период',
		description: `
**Назначение:** Предоставляет данные о воронке конверсии email-маркетинга за выбранный период по всем кампаниям пользователя.

**Что содержит:**
- **period**: Период, за который собрана статистика
- **recipients**: Общее количество получателей (контактов, которым планировалось отправить письма)
- **sent**: Количество успешно отправленных писем
- **opens**: Количество открытий писем
- **clicks**: Количество кликов по ссылкам в письмах
- **unsubs**: Количество отписок от рассылки
- **failed**: Количество неуспешных отправок

**Визуализация воронки:**
recipients (100%)
   |
   v
  sent (sent/recipients)
   |
   v
 opens (opens/sent)
   |
   v
 clicks (clicks/opens)
   |
   v
unsubs (unsubs/sent)

**Как использовать:**
\`\`\`javascript
// Получить данные воронки за последний месяц
const params = new URLSearchParams({
  from: new Date(Date.now() - 30*24*60*60*1000).toISOString(),
  to: new Date().toISOString()
});

fetch('/api/analytics/funnel?' + params.toString())
  .then(response => response.json())
  .then(data => {
    // Рассчитать коэффициенты конверсии
    const deliveryRate = data.sent / data.recipients;
    const openRate = data.opens / data.sent;
    const clickRate = data.clicks / data.opens;
    const unsubRate = data.unsubs / data.sent;
    
    console.log(\`Доставляемость: \${(deliveryRate * 100).toFixed(2)}%\`);
    console.log(\`Open Rate: \${(openRate * 100).toFixed(2)}%\`);
    console.log(\`Click-to-Open Rate: \${(clickRate * 100).toFixed(2)}%\`);
    console.log(\`Отписки: \${(unsubRate * 100).toFixed(2)}%\`);
  });
\`\`\`

**Практическое применение:**
- Анализ эффективности email-кампаний на каждом этапе воронки
- Выявление "узких мест" в процессе конверсии
- Сравнение эффективности разных типов кампаний
- Отслеживание изменений в поведении аудитории

**Примечания:**
- В отличие от сводки, этот эндпоинт возвращает только "сырые" данные без расчета коэффициентов
- Если за период нет данных, все значения будут равны 0
- Максимальный период запроса - 180 дней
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
		description: 'Воронка успешно получена',
		type: GetFunnelResponseDto,
		content: {
			'application/json': {
				examples: {
					'Типичная воронка': {
						summary: 'Пример типичной воронки конверсии',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							recipients: 10000,
							sent: 9800,
							opens: 3920,
							clicks: 980,
							unsubs: 98,
							failed: 200
						}
					},
					'Высокая конверсия': {
						summary: 'Пример воронки с высокой конверсией',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							recipients: 5000,
							sent: 4950,
							opens: 3465,
							clicks: 1733,
							unsubs: 25,
							failed: 50
						}
					},
					'Низкая конверсия': {
						summary: 'Пример воронки с низкой конверсией',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							recipients: 5000,
							sent: 4000,
							opens: 800,
							clicks: 80,
							unsubs: 200,
							failed: 1000
						}
					},
					'Пустой период': {
						summary: 'Пример для периода без данных',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							recipients: 0,
							sent: 0,
							opens: 0,
							clicks: 0,
							unsubs: 0,
							failed: 0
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
	async getFunnel(
		@Query() query: GetFunnelQueryDto,
		@Authorized() user: User
	): Promise<FunnelResult> {
		return this.useCase.execute({
			userId: user.id,
			from: query.from,
			to: query.to
		})
	}
}
