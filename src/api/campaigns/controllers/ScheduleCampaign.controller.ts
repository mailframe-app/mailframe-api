import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Post
} from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiForbiddenResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { ScheduleCampaignDto } from '../dtos/schedule-campaign.dto'
import { ScheduleCampaignUseCase } from '../usecase/ScheduleCampaign.usecase'

@ApiTags('Кампании / Запуск и планирование')
@Controller('campaigns')
export class ScheduleCampaignController {
	constructor(
		private readonly scheduleCampaignUseCase: ScheduleCampaignUseCase
	) {}

	@Post(':id/schedule')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Запланировать кампанию',
		description:
			'Переводит кампанию из статуса DRAFT в SCHEDULED, сохраняет снапшот шаблона и ставит задачу с задержкой до указанной даты и времени (scheduledAt). Перед планированием проверяется наличие всех необходимых полей: templateId, subject, smtpSettingsId, contactGroupId. Дата планирования должна быть в будущем.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для планирования',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiBody({
		description: 'Дата и время запланированного запуска',
		type: ScheduleCampaignDto,
		examples: {
			Tomorrow: {
				summary: 'Запуск на завтра',
				value: {
					scheduledAt: '2023-09-15T10:00:00.000Z'
				}
			},
			NextWeek: {
				summary: 'Запуск на следующую неделю',
				value: {
					scheduledAt: '2023-09-20T08:30:00.000Z'
				}
			}
		}
	})
	@ApiResponse({
		status: 200,
		description: 'Кампания успешно запланирована',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							success: true,
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							status: 'SCHEDULED',
							scheduledAt: '2023-09-15T10:00:00.000Z',
							recipientsCount: 150
						}
					}
				}
			}
		}
	})
	@ApiBadRequestResponse({
		description: 'Ошибка валидации данных',
		content: {
			'application/json': {
				examples: {
					InvalidDate: {
						summary: 'Некорректная дата',
						value: {
							statusCode: 400,
							message:
								'scheduledAt must be a valid ISO 8601 date string',
							error: 'Bad Request'
						}
					},
					MissingDate: {
						summary: 'Отсутствует дата',
						value: {
							statusCode: 400,
							message: 'scheduledAt is required',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Планирование невозможно',
		content: {
			'application/json': {
				examples: {
					NotDraft: {
						summary: 'Кампания не в статусе DRAFT',
						value: {
							statusCode: 403,
							message:
								'Планирование возможно только из статуса DRAFT',
							error: 'Forbidden'
						}
					},
					PastDate: {
						summary: 'Дата в прошлом',
						value: {
							statusCode: 403,
							message: 'Дата планирования должна быть в будущем',
							error: 'Forbidden'
						}
					},
					MissingFields: {
						summary: 'Отсутствуют обязательные поля',
						value: {
							statusCode: 403,
							message:
								'Для планирования необходимы поля: subject, templateId, contactGroupId, smtpSettingsId',
							error: 'Forbidden'
						}
					},
					NoAccess: {
						summary: 'Нет доступа к кампании',
						value: {
							statusCode: 403,
							message: 'Нет доступа к кампании',
							error: 'Forbidden'
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async schedule(
		@Param('id') id: string,
		@Body() dto: ScheduleCampaignDto,
		@Authorized() user: User
	) {
		return this.scheduleCampaignUseCase.execute(
			id,
			user.id,
			dto.scheduledAt
		)
	}
}
