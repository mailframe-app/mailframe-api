import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import {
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

import { StartCampaignUseCase } from '../usecase/StartCampaign.usecase'

@ApiTags('Кампании / Запуск и планирование')
@Controller('campaigns')
export class StartCampaignController {
	constructor(private readonly startCampaignUseCase: StartCampaignUseCase) {}

	@Post(':id/start')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Запустить кампанию',
		description:
			'Переводит кампанию из статуса DRAFT в QUEUED, сохраняет снапшот шаблона и ставит задачу отправки без задержки. Перед запуском проверяется наличие всех необходимых полей: templateId, subject, smtpSettingsId, contactGroupId. Запуск возможен только из статуса DRAFT.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для запуска',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiResponse({
		status: 200,
		description: 'Кампания успешно поставлена в очередь на отправку',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							success: true,
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							status: 'QUEUED',
							recipientsCount: 150
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Запуск невозможен',
		content: {
			'application/json': {
				examples: {
					NotDraft: {
						summary: 'Кампания не в статусе DRAFT',
						value: {
							statusCode: 403,
							message: 'Запуск возможен только из статуса DRAFT',
							error: 'Forbidden'
						}
					},
					MissingFields: {
						summary: 'Отсутствуют обязательные поля',
						value: {
							statusCode: 403,
							message:
								'Для запуска необходимы поля: subject, templateId, contactGroupId, smtpSettingsId',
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
	async start(@Param('id') id: string, @Authorized() user: User) {
		return this.startCampaignUseCase.execute(id, user.id)
	}
}
