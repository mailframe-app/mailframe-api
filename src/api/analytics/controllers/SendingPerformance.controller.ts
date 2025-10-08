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
	GetSendingPerformanceQueryDto,
	SendingBucket
} from '../dtos/get-sending-performance-query.dto'
import { GetSendingPerformanceResponseDto } from '../dtos/get-sending-performance-response.dto'
import {
	GetSendingPerformanceUseCase,
	SendingPerformanceResult
} from '../usecase/GetSendingPerformance.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class SendingPerformanceController {
	constructor(private readonly useCase: GetSendingPerformanceUseCase) {}

	@Get('sending/performance')
	@ApiOperation({
		summary: 'Производительность отправки',
		description: `
**Назначение:** Предоставляет данные о фактической скорости отправки email-сообщений и распределении отправок во времени за выбранный период.

**Что содержит:**
- **avgSendRatePerMin**: Средняя скорость отправки сообщений в минуту за период. Рассчитывается как totalSent / durationMinutes, где durationMinutes — время между первой и последней отправкой в периоде (не менее 1 минуты).
- **timeseries**: Массив точек для построения графика отправок, агрегированных по выбранному бакету (час/день):
  - t: Метка времени (ISO-8601, UTC)
  - sent: Количество отправленных писем в данном временном бакете

**Визуализация данных:**
Данные предназначены для построения линейных графиков, где:
- Ось X: время (t)
- Ось Y: количество отправленных писем (sent)
- Дополнительно: горизонтальная линия, показывающая среднюю скорость отправки (avgSendRatePerMin)

**Как использовать:**
\`\`\`javascript
// Получить данные о производительности отправки по часам за неделю
const params = new URLSearchParams({
  bucket: 'hour',
  from: '2023-01-01T00:00:00.000Z',
  to: '2023-01-07T23:59:59.999Z'
});

fetch('/api/analytics/sending/performance?' + params.toString())
  .then(response => response.json())
  .then(data => {
    console.log(\`Средняя скорость отправки: \${data.avgSendRatePerMin.toFixed(1)} писем/мин\`);
    
    // Найти пиковую нагрузку
    const maxPoint = data.timeseries.reduce((max, point) => 
      point.sent > max.sent ? point : max, 
      { t: '', sent: 0 }
    );
    
    if (maxPoint.sent > 0) {
      console.log(\`Пиковая нагрузка: \${maxPoint.sent} писем в \${new Date(maxPoint.t).toLocaleString()}\`);
    }
    
    // Построить график с использованием библиотеки визуализации
    const labels = data.timeseries.map(point => new Date(point.t).toLocaleString());
    const values = data.timeseries.map(point => point.sent);
    
    // Пример с Chart.js
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Отправлено писем',
          data: values,
          borderColor: 'rgba(54, 162, 235, 1)',
          tension: 0.1
        }]
      }
    });
  });
\`\`\`

**Практическое применение:**
- Мониторинг пиков нагрузки на систему отправки
- Планирование оптимального времени для массовых рассылок
- Диагностика проблем с производительностью отправки
- Оценка необходимости масштабирования инфраструктуры

**Примечания:**
- Если за период нет отправок, avgSendRatePerMin будет равен 0, а timeseries будет пустым массивом
- Для получения данных по дням рекомендуется использовать bucket='day' для периодов более 7 дней
- Для детального анализа пиковых нагрузок рекомендуется использовать bucket='hour' для периодов до 7 дней
		`
	})
	@ApiQuery({
		name: 'bucket',
		enum: SendingBucket,
		required: true,
		description:
			'Размер временного бакета агрегации (hour - час, day - день)',
		example: 'hour'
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
		name: 'tz',
		required: false,
		description:
			'Часовой пояс для фронта (агрегации выполняются в UTC). Не влияет на расчеты.',
		example: 'Europe/Moscow'
	})
	@ApiOkResponse({
		description: 'Данные производительности успешно получены',
		type: GetSendingPerformanceResponseDto,
		content: {
			'application/json': {
				examples: {
					'Почасовые данные': {
						summary: 'Пример почасовых данных производительности',
						value: {
							avgSendRatePerMin: 42.3,
							timeseries: [
								{ t: '2023-01-01T10:00:00.000Z', sent: 1250 },
								{ t: '2023-01-01T11:00:00.000Z', sent: 1840 },
								{ t: '2023-01-01T12:00:00.000Z', sent: 2560 },
								{ t: '2023-01-01T13:00:00.000Z', sent: 1980 },
								{ t: '2023-01-01T14:00:00.000Z', sent: 1420 },
								{ t: '2023-01-01T15:00:00.000Z', sent: 950 }
							]
						}
					},
					'Ежедневные данные': {
						summary: 'Пример ежедневных данных производительности',
						value: {
							avgSendRatePerMin: 15.7,
							timeseries: [
								{ t: '2023-01-01T00:00:00.000Z', sent: 12500 },
								{ t: '2023-01-02T00:00:00.000Z', sent: 8400 },
								{ t: '2023-01-03T00:00:00.000Z', sent: 10200 },
								{ t: '2023-01-04T00:00:00.000Z', sent: 9800 },
								{ t: '2023-01-05T00:00:00.000Z', sent: 11300 }
							]
						}
					},
					'Высокая нагрузка': {
						summary: 'Пример данных с пиковой нагрузкой',
						value: {
							avgSendRatePerMin: 85.2,
							timeseries: [
								{ t: '2023-01-01T08:00:00.000Z', sent: 2100 },
								{ t: '2023-01-01T09:00:00.000Z', sent: 3500 },
								{ t: '2023-01-01T10:00:00.000Z', sent: 8200 },
								{ t: '2023-01-01T11:00:00.000Z', sent: 5400 },
								{ t: '2023-01-01T12:00:00.000Z', sent: 3800 },
								{ t: '2023-01-01T13:00:00.000Z', sent: 2200 }
							]
						}
					},
					'Пустой результат': {
						summary: 'Пример для периода без отправок',
						value: {
							avgSendRatePerMin: 0,
							timeseries: []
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
					'Неверный бакет': {
						summary: 'Указан неподдерживаемый размер бакета',
						value: {
							statusCode: 400,
							message:
								'bucket must be one of the following values: hour, day',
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
	async getPerformance(
		@Query() query: GetSendingPerformanceQueryDto,
		@Authorized() user: User
	): Promise<SendingPerformanceResult> {
		return this.useCase.execute({ userId: user.id, ...query })
	}
}
