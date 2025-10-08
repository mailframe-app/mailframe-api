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

import { GetErrorsTopQueryDto } from '../dtos/get-errors-top-query.dto'
import { GetErrorsTopResponseDto } from '../dtos/get-errors-top-response.dto'
import {
	ErrorsTopResult,
	GetErrorsTopUseCase
} from '../usecase/GetErrorsTop.usecase'

@ApiTags('Аналитика')
@Controller('analytics')
export class ErrorsTopController {
	constructor(private readonly useCase: GetErrorsTopUseCase) {}

	@Get('errors')
	@ApiOperation({
		summary: 'Топ ошибок доставки за период',
		description: `
**Назначение:** Предоставляет агрегированную статистику по ошибкам доставки email-сообщений за выбранный период.

**Что содержит:**
- **period**: Период, за который собрана статистика
- **items**: Массив объектов с информацией об ошибках, отсортированный по количеству в порядке убывания:
  - message: Текст сообщения об ошибке
  - count: Количество таких ошибок за период
  - share: Доля от общего числа ошибок (от 0 до 1)
  - lastAt: Дата и время последнего появления ошибки

**Как использовать:**
\`\`\`javascript
// Получить топ-10 ошибок за последний месяц
const params = new URLSearchParams({
  from: new Date(Date.now() - 30*24*60*60*1000).toISOString(),
  to: new Date().toISOString(),
  limit: 10
});

fetch('/api/analytics/errors?' + params.toString())
  .then(response => response.json())
  .then(data => {
    // Вывести топ-3 наиболее частых ошибки
    const top3 = data.items.slice(0, 3);
    console.log('Наиболее частые ошибки:');
    top3.forEach((error, index) => {
      console.log(\`\${index + 1}. \${error.message} - \${Math.round(error.share * 100)}% (\${error.count} раз)\`);
    });
  });
\`\`\`

**Практическое применение:**
- Выявление и устранение наиболее частых проблем с доставкой писем
- Мониторинг качества базы email-адресов
- Диагностика проблем с SMTP-серверами
- Улучшение доставляемости кампаний

**Примечания:**
- Если за период нет ошибок, возвращается пустой массив items
- Параметр limit позволяет ограничить количество возвращаемых ошибок (по умолчанию 10)
- Ошибки классифицируются как HARD (постоянные) и SOFT (временные)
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
		name: 'limit',
		required: false,
		description: 'Количество ошибок в топе (1..50). По умолчанию 10',
		example: 10
	})
	@ApiQuery({
		name: 'tz',
		required: false,
		description:
			'Часовой пояс для фронта (агрегации выполняются в UTC). Не влияет на расчеты.',
		example: 'Europe/Moscow'
	})
	@ApiOkResponse({
		description: 'Топ ошибок успешно получен',
		type: GetErrorsTopResponseDto,
		content: {
			'application/json': {
				examples: {
					'Типичные ошибки': {
						summary: 'Пример типичных ошибок доставки',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							items: [
								{
									message:
										'[HARD] Invalid recipient email address',
									count: 120,
									share: 0.34,
									lastAt: '2023-01-28T12:01:00.000Z'
								},
								{
									message: '[SOFT] Mailbox full',
									count: 85,
									share: 0.24,
									lastAt: '2023-01-30T15:42:12.000Z'
								},
								{
									message: '[HARD] Domain not found',
									count: 65,
									share: 0.18,
									lastAt: '2023-01-29T08:15:30.000Z'
								},
								{
									message: '[SOFT] Temporary server error',
									count: 45,
									share: 0.13,
									lastAt: '2023-01-31T09:22:45.000Z'
								},
								{
									message: '[HARD] Mailbox does not exist',
									count: 40,
									share: 0.11,
									lastAt: '2023-01-27T14:05:18.000Z'
								}
							]
						}
					},
					'Пустой результат': {
						summary: 'Пример для периода без ошибок',
						value: {
							period: {
								from: '2023-01-01T00:00:00.000Z',
								to: '2023-01-31T23:59:59.999Z'
							},
							items: []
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
					'Неверный лимит': {
						summary: 'Значение limit вне допустимого диапазона',
						value: {
							statusCode: 400,
							message: 'limit must be between 1 and 50',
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
	async getErrorsTop(
		@Query() query: GetErrorsTopQueryDto,
		@Authorized() user: User
	): Promise<ErrorsTopResult> {
		return this.useCase.execute({
			userId: user.id,
			from: query.from,
			to: query.to,
			limit: query.limit
		})
	}
}
