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

import { CancelCampaignUseCase } from '../usecase/CancelCampaign.usecase'

@ApiTags('Кампании / Управление отправкой')
@Controller('campaigns')
export class CancelCampaignController {
	constructor(
		private readonly cancelCampaignUseCase: CancelCampaignUseCase
	) {}

	@Post(':id/cancel')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Отменить кампанию',
		description:
			'Отменяет кампанию, переводя ее в статус CANCELED. Доступно для кампаний в статусах DRAFT, QUEUED, SCHEDULED и SENDING. При отмене удаляются ожидающие задачи из очереди. Для кампаний в статусе SENDING отменяются только задачи, которые еще не начали выполняться.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для отмены',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiResponse({
		status: 200,
		description: 'Кампания успешно отменена',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							success: true,
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							previousStatus: 'SCHEDULED',
							status: 'CANCELED',
							removedJobs: 1
						}
					},
					PartialSending: {
						summary: 'Частичная отмена отправки',
						value: {
							success: true,
							campaignId: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
							previousStatus: 'SENDING',
							status: 'CANCELED',
							removedJobs: 5,
							sentCount: 45,
							totalCount: 50
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Отмена невозможна',
		content: {
			'application/json': {
				examples: {
					WrongStatus: {
						summary: 'Недопустимый статус',
						value: {
							statusCode: 403,
							message: 'Отмена недоступна из статуса SENT',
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
	async cancel(@Param('id') id: string, @Authorized() user: User) {
		return this.cancelCampaignUseCase.execute(id, user.id)
	}
}
