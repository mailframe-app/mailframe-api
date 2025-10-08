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

import { GetEngagementDistributionQueryDto } from '../dtos/get-engagement-distribution-query.dto'
import { GetEngagementDistributionResponseDto } from '../dtos/get-engagement-distribution-response.dto'
import { EngagementDistribution } from '../types/analytics.types'
import {
	EngagementDistributionParams,
	GetEngagementDistributionUseCase
} from '../usecase/GetEngagementDistribution.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class EngagementDistributionController {
	constructor(private readonly useCase: GetEngagementDistributionUseCase) {}

	@Get('engagement/distribution')
	@ApiOperation({
		summary: 'Распределение engagementScore',
		description: `
**Назначение:** Предоставляет данные о распределении значений engagementScore по всем активным контактам пользователя для анализа структуры базы и сегментации аудитории.

**Что измеряется:**
- engagementScore — "оценка вовлеченности" контакта, которая меняется от событий взаимодействия с письмами:
  - Повышающие факторы: отправка письма (sent), открытие (open), клик (click)
  - Понижающие факторы: ошибки доставки (hard/soft fail), отписка (unsubscribe)
  - Естественное снижение: ночной decay (постепенное снижение при отсутствии активности)

**Что содержит ответ:**
- **min**: Минимальное значение engagementScore среди всех активных контактов
- **max**: Максимальное значение engagementScore среди всех активных контактов
- **bins**: Массив объектов для построения гистограммы распределения:
  - range: Массив из двух чисел [нижняя_граница, верхняя_граница] — диапазон значений для данного бина
  - count: Количество контактов, попавших в этот диапазон

**Визуализация данных:**
Данные предназначены для построения гистограммы, где:
- Ось X: диапазоны значений engagementScore (range)
- Ось Y: количество контактов в каждом диапазоне (count)

**Как использовать:**
\`\`\`javascript
// Получить распределение engagementScore с 20 бинами (по умолчанию)
fetch('/api/analytics/engagement/distribution')
  .then(response => response.json())
  .then(data => {
    // Построить гистограмму с использованием библиотеки визуализации
    const labels = data.bins.map(bin => \`\${bin.range[0]}-\${bin.range[1]}\`);
    const values = data.bins.map(bin => bin.count);
    
    // Пример с Chart.js
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Количество контактов',
          data: values,
          backgroundColor: 'rgba(75, 192, 192, 0.5)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
    
    // Анализ распределения
    const totalContacts = values.reduce((sum, count) => sum + count, 0);
    console.log(\`Всего активных контактов: \${totalContacts}\`);
    console.log(\`Диапазон значений: от \${data.min} до \${data.max}\`);
    
    // Пример сегментации
    const lowEngagement = data.bins
      .filter(bin => bin.range[1] <= 50)
      .reduce((sum, bin) => sum + bin.count, 0);
    
    const mediumEngagement = data.bins
      .filter(bin => bin.range[0] > 50 && bin.range[1] <= 150)
      .reduce((sum, bin) => sum + bin.count, 0);
    
    const highEngagement = data.bins
      .filter(bin => bin.range[0] > 150)
      .reduce((sum, bin) => sum + bin.count, 0);
    
    console.log(\`Низкая вовлеченность (0-50): \${lowEngagement} контактов (\${Math.round(lowEngagement/totalContacts*100)}%)\`);
    console.log(\`Средняя вовлеченность (51-150): \${mediumEngagement} контактов (\${Math.round(mediumEngagement/totalContacts*100)}%)\`);
    console.log(\`Высокая вовлеченность (>150): \${highEngagement} контактов (\${Math.round(highEngagement/totalContacts*100)}%)\`);
  });

// Получить более детальное распределение с 50 бинами
fetch('/api/analytics/engagement/distribution?bins=50')
  .then(response => response.json())
  .then(data => {
    // Аналогичная обработка с более детальной гранулярностью
  });
\`\`\`

**Практическое применение:**
- Сегментация базы контактов по уровню вовлеченности для таргетированных рассылок
- Оценка эффективности стратегий email-маркетинга по изменению распределения
- Выявление проблем с качеством базы контактов
- Планирование кампаний по реактивации "холодных" контактов

**Примечания:**
- Анализируются только активные контакты (isDeleted=false)
- Если bins пустой — контактов нет или у всех одинаковый score
- Параметр bins позволяет регулировать детализацию гистограммы (2-100, по умолчанию 20)
- Это статичный "срез" текущего состояния, а не тренд по времени
		`
	})
	@ApiQuery({
		name: 'bins',
		required: false,
		description: 'Количество бинов гистограммы (2..100). По умолчанию 20',
		example: 20
	})
	@ApiQuery({
		name: 'tz',
		required: false,
		description: 'Часовой пояс для фронта (не влияет на расчёт)',
		example: 'Europe/Moscow'
	})
	@ApiOkResponse({
		description: 'Гистограмма успешно получена',
		type: GetEngagementDistributionResponseDto,
		content: {
			'application/json': {
				examples: {
					'Равномерное распределение': {
						summary:
							'Пример равномерного распределения вовлеченности',
						value: {
							min: 0,
							max: 350,
							bins: [
								{ range: [0, 17], count: 120 },
								{ range: [18, 35], count: 145 },
								{ range: [36, 53], count: 130 },
								{ range: [54, 71], count: 150 },
								{ range: [72, 89], count: 135 },
								{ range: [90, 107], count: 125 },
								{ range: [108, 125], count: 140 },
								{ range: [126, 143], count: 120 },
								{ range: [144, 161], count: 110 },
								{ range: [162, 179], count: 100 },
								{ range: [180, 197], count: 90 },
								{ range: [198, 215], count: 85 },
								{ range: [216, 233], count: 70 },
								{ range: [234, 251], count: 60 },
								{ range: [252, 269], count: 50 },
								{ range: [270, 287], count: 40 },
								{ range: [288, 305], count: 30 },
								{ range: [306, 323], count: 20 },
								{ range: [324, 341], count: 10 },
								{ range: [342, 350], count: 5 }
							]
						}
					},
					'Смещение влево': {
						summary:
							'Пример распределения с преобладанием низких значений',
						value: {
							min: 0,
							max: 300,
							bins: [
								{ range: [0, 15], count: 450 },
								{ range: [16, 30], count: 380 },
								{ range: [31, 45], count: 320 },
								{ range: [46, 60], count: 250 },
								{ range: [61, 75], count: 180 },
								{ range: [76, 90], count: 120 },
								{ range: [91, 105], count: 90 },
								{ range: [106, 120], count: 70 },
								{ range: [121, 135], count: 50 },
								{ range: [136, 150], count: 35 },
								{ range: [151, 165], count: 25 },
								{ range: [166, 180], count: 15 },
								{ range: [181, 195], count: 10 },
								{ range: [196, 210], count: 8 },
								{ range: [211, 225], count: 6 },
								{ range: [226, 240], count: 5 },
								{ range: [241, 255], count: 4 },
								{ range: [256, 270], count: 3 },
								{ range: [271, 285], count: 2 },
								{ range: [286, 300], count: 1 }
							]
						}
					},
					'Смещение вправо': {
						summary:
							'Пример распределения с преобладанием высоких значений',
						value: {
							min: 0,
							max: 300,
							bins: [
								{ range: [0, 15], count: 5 },
								{ range: [16, 30], count: 10 },
								{ range: [31, 45], count: 15 },
								{ range: [46, 60], count: 25 },
								{ range: [61, 75], count: 40 },
								{ range: [76, 90], count: 60 },
								{ range: [91, 105], count: 85 },
								{ range: [106, 120], count: 110 },
								{ range: [121, 135], count: 140 },
								{ range: [136, 150], count: 170 },
								{ range: [151, 165], count: 200 },
								{ range: [166, 180], count: 230 },
								{ range: [181, 195], count: 260 },
								{ range: [196, 210], count: 280 },
								{ range: [211, 225], count: 290 },
								{ range: [226, 240], count: 270 },
								{ range: [241, 255], count: 230 },
								{ range: [256, 270], count: 180 },
								{ range: [271, 285], count: 120 },
								{ range: [286, 300], count: 80 }
							]
						}
					},
					'Бимодальное распределение': {
						summary: 'Пример распределения с двумя пиками',
						value: {
							min: 0,
							max: 300,
							bins: [
								{ range: [0, 15], count: 80 },
								{ range: [16, 30], count: 120 },
								{ range: [31, 45], count: 180 },
								{ range: [46, 60], count: 230 },
								{ range: [61, 75], count: 190 },
								{ range: [76, 90], count: 140 },
								{ range: [91, 105], count: 100 },
								{ range: [106, 120], count: 70 },
								{ range: [121, 135], count: 50 },
								{ range: [136, 150], count: 60 },
								{ range: [151, 165], count: 90 },
								{ range: [166, 180], count: 130 },
								{ range: [181, 195], count: 180 },
								{ range: [196, 210], count: 240 },
								{ range: [211, 225], count: 200 },
								{ range: [226, 240], count: 150 },
								{ range: [241, 255], count: 100 },
								{ range: [256, 270], count: 60 },
								{ range: [271, 285], count: 30 },
								{ range: [286, 300], count: 10 }
							]
						}
					},
					'Пустой результат': {
						summary: 'Пример для базы без контактов',
						value: {
							min: 0,
							max: 0,
							bins: []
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
					'Неверное количество бинов': {
						summary: 'Количество бинов вне допустимого диапазона',
						value: {
							statusCode: 400,
							message: 'bins must be between 2 and 100',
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
	async getDistribution(
		@Query() query: GetEngagementDistributionQueryDto,
		@Authorized() user: User
	): Promise<EngagementDistribution> {
		const params: EngagementDistributionParams = {
			userId: user.id,
			bins: query.bins
		}
		return this.useCase.execute(params)
	}
}
