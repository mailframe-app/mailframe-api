import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiCreatedResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { CreateCampaignDto } from '../dtos/create-campaign.dto'
import { CreateCampaignUseCase } from '../usecase/CreateCampaign.usecase'

@ApiTags('Кампании / Черновики и просмотр')
@Controller('campaigns')
export class CreateCampaignController {
	constructor(
		private readonly createCampaignUseCase: CreateCampaignUseCase
	) {}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: 'Создать черновик кампании',
		description:
			'Создаёт кампанию в статусе DRAFT. Тело может быть пустым или содержать начальные данные для кампании. Если имя не указано, оно генерируется автоматически в формате "Новая рассылка DD.MM.YYYY г."\n\nПоля можно передавать частями на этапе редактирования через метод PATCH.'
	})
	@ApiBody({
		required: false,
		description: 'Начальные поля кампании (необязательно)',
		type: CreateCampaignDto,
		examples: {
			Minimal: {
				summary: 'Пустое тело',
				value: {}
			},
			WithName: {
				summary: 'Только с названием',
				value: {
					name: 'Рассылка для команды'
				}
			},
			WithSubject: {
				summary: 'С темой письма',
				value: {
					name: 'Рассылка для команды',
					subject: 'Добро пожаловать в команду'
				}
			},
			WithSchedule: {
				summary: 'С запланированной датой',
				value: {
					name: 'Рассылка для команды',
					subject: 'Добро пожаловать',
					scheduledAt: '2023-09-15T10:00:00.000Z'
				}
			},
			Full: {
				summary: 'С указанием всех полей',
				value: {
					name: 'Рассылка для команды',
					subject: 'Добро пожаловать',
					templateId: '45b440d0-913f-4014-879e-847b0d7de5ca',
					contactGroupId: '415574a2-7e0b-4b80-80b4-d68fa98c3faa',
					smtpSettingsId: '82ccfbf2-0bc3-4d4c-bd74-ed245fa4820f',
					scheduledAt: '2023-09-15T10:00:00.000Z'
				}
			}
		}
	})
	@ApiCreatedResponse({
		description: 'Кампания успешно создана',
		content: {
			'application/json': {
				examples: {
					MinimalCreated: {
						summary: 'Созданная кампания с автоматическим именем',
						value: {
							id: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							name: 'Новая рассылка 12.09.2023 г.',
							status: 'DRAFT',
							subject: null,
							scheduledAt: null,
							createdAt: '2023-09-12T10:21:23.399Z',
							updatedAt: '2023-09-12T10:21:23.399Z',
							templateId: null,
							contactGroupId: null,
							smtpSettingsId: null
						}
					},
					CustomCreated: {
						summary: 'Созданная кампания с указанными полями',
						value: {
							id: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
							name: 'Рассылка для команды',
							status: 'DRAFT',
							subject: 'Добро пожаловать',
							scheduledAt: '2023-09-15T10:00:00.000Z',
							createdAt: '2023-09-12T10:25:45.123Z',
							updatedAt: '2023-09-12T10:25:45.123Z',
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
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async create(@Body() dto: CreateCampaignDto, @Authorized() user: User) {
		return this.createCampaignUseCase.execute(user.id, dto)
	}
}
