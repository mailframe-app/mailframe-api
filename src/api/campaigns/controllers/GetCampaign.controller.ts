import { Controller, Get, Param } from '@nestjs/common'
import {
	ApiNotFoundResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetCampaignUseCase } from '../usecase/GetCampaign.usecase'

@ApiTags('Кампании / Черновики и просмотр')
@Controller('campaigns')
export class GetCampaignController {
	constructor(private readonly getCampaignUseCase: GetCampaignUseCase) {}

	@Get(':id')
	@ApiOperation({
		summary: 'Детали кампании',
		description:
			'Возвращает подробную информацию о кампании по её ID. Включает основные поля кампании, но без содержимого шаблона (templateHtml).'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiResponse({
		status: 200,
		description: 'Детали кампании',
		content: {
			'application/json': {
				examples: {
					Draft: {
						summary: 'Черновик кампании',
						value: {
							id: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							name: 'Новая рассылка',
							status: 'DRAFT',
							subject: 'Специальное предложение',
							scheduledAt: null,
							sentAt: null,
							createdAt: '2023-09-10T08:00:00Z',
							updatedAt: '2023-09-10T08:30:00Z',
							templateName: 'Шаблон акции',
							variableMapping: {
								company_name: 'Наша Компания',
								offer_text: 'скидка 20%',
								valid_until: '31 декабря'
							},
							templateId: '45b440d0-913f-4014-879e-847b0d7de5ca',
							contactGroupId:
								'415574a2-7e0b-4b80-80b4-d68fa98c3faa',
							smtpSettingsId:
								'82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f'
						}
					},
					Scheduled: {
						summary: 'Запланированная кампания',
						value: {
							id: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
							name: 'Еженедельная рассылка',
							status: 'SCHEDULED',
							subject: 'Новости недели',
							scheduledAt: '2023-09-15T10:00:00Z',
							sentAt: null,
							createdAt: '2023-09-10T09:00:00Z',
							updatedAt: '2023-09-10T09:15:00Z',
							templateName: 'Новостной шаблон',
							variableMapping: {
								week_number: '37',
								top_news: 'Запуск нового продукта'
							},
							templateId: '67d440d0-913f-4014-879e-847b0d7de123',
							contactGroupId:
								'789574a2-7e0b-4b80-80b4-d68fa98c3abc',
							smtpSettingsId:
								'82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f'
						}
					},
					Sent: {
						summary: 'Отправленная кампания',
						value: {
							id: 'b2c3d4e5-f6a7-4827-8085-abfcf0a53e4d',
							name: 'Уведомление о событии',
							status: 'SENT',
							subject: 'Приглашение на вебинар',
							scheduledAt: '2023-09-01T12:00:00Z',
							sentAt: '2023-09-01T12:00:05Z',
							createdAt: '2023-08-25T14:30:00Z',
							updatedAt: '2023-09-01T12:05:00Z',
							templateName: 'Шаблон приглашения',
							variableMapping: {
								event_name: 'Мастер-класс по маркетингу',
								event_date: '15 сентября',
								event_link: 'https://example.com/webinar'
							},
							templateId: '89e440d0-913f-4014-879e-847b0d7de456',
							contactGroupId:
								'123574a2-7e0b-4b80-80b4-d68fa98c3def',
							smtpSettingsId:
								'82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f'
						}
					}
				}
			}
		}
	})
	@ApiNotFoundResponse({ description: 'Кампания не найдена' })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async get(@Param('id') id: string, @Authorized() user: User) {
		return this.getCampaignUseCase.execute(id, user.id)
	}
}
