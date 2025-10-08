import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Param,
	Patch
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

import { UpdateCampaignDto } from '../dtos/update-campaign.dto'
import { UpdateCampaignUseCase } from '../usecase/UpdateCampaign.usecase'

@ApiTags('Кампании / Черновики и просмотр')
@Controller('campaigns')
export class UpdateCampaignController {
	constructor(
		private readonly updateCampaignUseCase: UpdateCampaignUseCase
	) {}

	@Patch(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Обновить черновик кампании',
		description:
			'Частичное обновление полей кампании. Доступно только в статусе DRAFT. Можно обновлять поля по одному или несколько за раз. Поля, которые не указаны в запросе, остаются без изменений.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для обновления',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiBody({
		description: 'Поля для обновления',
		type: UpdateCampaignDto,
		examples: {
			Subject: {
				summary: 'Обновление темы письма',
				value: {
					subject: 'Новая тема письма'
				}
			},
			Template: {
				summary: 'Обновление шаблона',
				value: {
					templateId: '45b440d0-913f-4014-879e-847b0d7de5ca'
				}
			},
			ContactGroup: {
				summary: 'Обновление группы контактов',
				value: {
					contactGroupId: '415574a2-7e0b-4b80-80b4-d68fa98c3faa'
				}
			},
			SmtpSettings: {
				summary: 'Обновление настроек SMTP',
				value: {
					smtpSettingsId: '82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f'
				}
			},
			Schedule: {
				summary: 'Обновление запланированной даты',
				value: {
					scheduledAt: '2023-09-15T10:00:00.000Z'
				}
			},
			Multiple: {
				summary: 'Обновление нескольких полей',
				value: {
					subject: 'Специальное предложение',
					templateId: '45b440d0-913f-4014-879e-847b0d7de5ca',
					scheduledAt: '2023-09-15T10:00:00.000Z'
				}
			}
		}
	})
	@ApiResponse({
		status: 200,
		description: 'Кампания успешно обновлена',
		content: {
			'application/json': {
				examples: {
					Updated: {
						value: {
							id: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							status: 'DRAFT',
							subject: 'Специальное предложение',
							name: 'Рассылка для команды',
							scheduledAt: '2023-09-15T10:00:00.000Z',
							createdAt: '2023-09-12T10:21:23.399Z',
							updatedAt: '2023-09-12T10:30:45.123Z',
							templateId: '45b440d0-913f-4014-879e-847b0d7de5ca',
							contactGroupId:
								'415574a2-7e0b-4b80-80b4-d68fa98c3faa',
							smtpSettingsId:
								'82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f'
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
					InvalidUuid: {
						summary: 'Некорректный UUID',
						value: {
							statusCode: 400,
							message: 'smtpSettingsId must be a UUID',
							error: 'Bad Request'
						}
					},
					InvalidDate: {
						summary: 'Некорректная дата',
						value: {
							statusCode: 400,
							message:
								'scheduledAt must be a valid ISO 8601 date string',
							error: 'Bad Request'
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Доступ запрещен',
		content: {
			'application/json': {
				examples: {
					NotDraft: {
						summary: 'Кампания не в статусе DRAFT',
						value: {
							statusCode: 403,
							message:
								'Редактирование доступно только в статусе DRAFT',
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
					},
					NoAccessToTemplate: {
						summary: 'Нет доступа к шаблону',
						value: {
							statusCode: 403,
							message: 'Нет доступа к указанному шаблону',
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
	async update(
		@Param('id') id: string,
		@Body() dto: UpdateCampaignDto,
		@Authorized() user: User
	) {
		return this.updateCampaignUseCase.execute(id, dto, user.id)
	}
}
