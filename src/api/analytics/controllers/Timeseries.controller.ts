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

import {
	GetTimeseriesQueryDto,
	TimeseriesBucket,
	TimeseriesMetric
} from '../dtos/get-timeseries-query.dto'
import { GetTimeseriesResponseDto } from '../dtos/get-timeseries-response.dto'
import {
	GetTimeseriesUseCase,
	TimeseriesResult
} from '../usecase/GetTimeseries.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class TimeseriesController {
	constructor(private readonly useCase: GetTimeseriesUseCase) {}

	@Get('timeseries')
	@ApiOperation({
		summary: 'Таймсерии по событиям',
		description: `
**Назначение:** Предоставляет данные для построения графиков по метрикам \`sent\`, \`opened\`, \`clicked\` с агрегацией по часу или дню за выбранный период.

**Что содержит:**
- **metric**: Запрошенная метрика ('sent', 'opened', 'clicked')
- **bucket**: Размер временного бакета агрегации ('hour', 'day')
- **points**: Массив точек временного ряда, где каждая точка содержит:
  - t: Метка времени (ISO-8601, UTC)
  - value: Значение метрики в данном временном бакете

**Визуализация данных:**
Данные предназначены для построения линейных графиков, где:
- Ось X: время (t)
- Ось Y: количество событий (value)

**Как использовать:**
\`\`\`javascript
// Пример 1: Получить открытия по дням за последние 30 дней
const params = new URLSearchParams({
  metric: 'opened',
  bucket: 'day',
  from: new Date(Date.now() - 30*24*60*60*1000).toISOString(),
  to: new Date().toISOString()
});

fetch('/api/analytics/timeseries?' + params.toString())
  .then(response => response.json())
  .then(data => {
    // Построить график с использованием библиотеки визуализации
    const labels = data.points.map(point => new Date(point.t).toLocaleDateString());
    const values = data.points.map(point => point.value);
    
    // Пример с Chart.js
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Открытия писем',
          data: values,
          borderColor: 'rgba(75, 192, 192, 1)',
          tension: 0.1
        }]
      }
    });
  });

// Пример 2: Получить клики по часам для конкретной кампании
const campaignParams = new URLSearchParams({
  metric: 'clicked',
  bucket: 'hour',
  from: '2023-01-01T00:00:00.000Z',
  to: '2023-01-02T00:00:00.000Z',
  campaignId: '550e8400-e29b-41d4-a716-446655440000'
});

fetch('/api/analytics/timeseries?' + campaignParams.toString())
  .then(response => response.json())
  .then(data => {
    console.log(\`Всего кликов: \${data.points.reduce((sum, point) => sum + point.value, 0)}\`);
    console.log(\`Пиковое значение: \${Math.max(...data.points.map(point => point.value))}\`);
  });
\`\`\`

**Практическое применение:**
- Анализ времени суток/дней недели с наибольшей активностью аудитории
- Отслеживание динамики открытий/кликов после отправки кампании
- Сравнение эффективности разных кампаний во времени
- Выявление трендов и сезонных паттернов в поведении аудитории

**Примечания:**
- Все даты интерпретируются и возвращаются в UTC
- Период ограничен 180 днями
- При bucket='hour' рекомендуется запрашивать не более 7 дней для оптимальной визуализации
- Пустые бакеты (без событий) не включаются в ответ
		`
	})
	@ApiQuery({
		name: 'metric',
		enum: TimeseriesMetric,
		required: true,
		description:
			'Метрика для агрегации (sent - отправки, opened - открытия, clicked - клики)',
		example: 'opened'
	})
	@ApiQuery({
		name: 'bucket',
		enum: TimeseriesBucket,
		required: true,
		description: 'Размер временного бакета (hour - час, day - день)',
		example: 'day'
	})
	@ApiQuery({
		name: 'from',
		required: true,
		description: 'Начало периода (ISO-8601, UTC)',
		example: '2023-01-01T00:00:00.000Z'
	})
	@ApiQuery({
		name: 'to',
		required: true,
		description: 'Конец периода (ISO-8601, UTC)',
		example: '2023-01-07T23:59:59.999Z'
	})
	@ApiQuery({
		name: 'campaignId',
		required: false,
		description:
			'Опциональный фильтр по кампании (UUID). Если не указан, данные агрегируются по всем кампаниям пользователя.',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@ApiQuery({
		name: 'tz',
		required: false,
		description:
			'Часовой пояс для фронта (агрегации остаются в UTC). Не влияет на расчеты.',
		example: 'Europe/Moscow'
	})
	@ApiOkResponse({
		description: 'Таймсерии успешно получены',
		type: GetTimeseriesResponseDto,
		content: {
			'application/json': {
				examples: {
					'Открытия по дням': {
						summary: 'Пример данных открытий по дням',
						value: {
							metric: 'opened',
							bucket: 'day',
							points: [
								{ t: '2023-01-01T00:00:00.000Z', value: 120 },
								{ t: '2023-01-02T00:00:00.000Z', value: 95 },
								{ t: '2023-01-03T00:00:00.000Z', value: 145 },
								{ t: '2023-01-04T00:00:00.000Z', value: 110 },
								{ t: '2023-01-05T00:00:00.000Z', value: 105 },
								{ t: '2023-01-06T00:00:00.000Z', value: 85 },
								{ t: '2023-01-07T00:00:00.000Z', value: 65 }
							]
						}
					},
					'Клики по часам': {
						summary: 'Пример данных кликов по часам за сутки',
						value: {
							metric: 'clicked',
							bucket: 'hour',
							points: [
								{ t: '2023-01-01T08:00:00.000Z', value: 5 },
								{ t: '2023-01-01T09:00:00.000Z', value: 12 },
								{ t: '2023-01-01T10:00:00.000Z', value: 25 },
								{ t: '2023-01-01T11:00:00.000Z', value: 18 },
								{ t: '2023-01-01T12:00:00.000Z', value: 15 },
								{ t: '2023-01-01T13:00:00.000Z', value: 22 },
								{ t: '2023-01-01T14:00:00.000Z', value: 19 },
								{ t: '2023-01-01T15:00:00.000Z', value: 14 },
								{ t: '2023-01-01T16:00:00.000Z', value: 10 },
								{ t: '2023-01-01T17:00:00.000Z', value: 8 },
								{ t: '2023-01-01T18:00:00.000Z', value: 6 },
								{ t: '2023-01-01T19:00:00.000Z', value: 3 }
							]
						}
					},
					'Отправки по дням': {
						summary: 'Пример данных отправок по дням',
						value: {
							metric: 'sent',
							bucket: 'day',
							points: [
								{ t: '2023-01-01T00:00:00.000Z', value: 5000 },
								{ t: '2023-01-03T00:00:00.000Z', value: 3500 },
								{ t: '2023-01-07T00:00:00.000Z', value: 4200 }
							]
						}
					},
					'Пустой результат': {
						summary: 'Пример для периода без данных',
						value: {
							metric: 'opened',
							bucket: 'day',
							points: []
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
					'Неверный UUID': {
						summary: 'Некорректный формат UUID для campaignId',
						value: {
							statusCode: 400,
							message: 'campaignId must be a valid UUID',
							error: 'Bad Request'
						}
					},
					'Неверная метрика': {
						summary: 'Указана неподдерживаемая метрика',
						value: {
							statusCode: 400,
							message:
								'metric must be one of the following values: sent, opened, clicked',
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
	async getTimeseries(
		@Query() query: GetTimeseriesQueryDto,
		@Authorized() user: User
	): Promise<TimeseriesResult> {
		return this.useCase.execute({ userId: user.id, ...query })
	}
}
