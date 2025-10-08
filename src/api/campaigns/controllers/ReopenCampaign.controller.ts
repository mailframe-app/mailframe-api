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

import { ReopenCampaignUseCase } from '../usecase/ReopenCampaign.usecase'

@ApiTags('Кампании / Управление отправкой')
@Controller('campaigns')
export class ReopenCampaignController {
	constructor(
		private readonly reopenCampaignUseCase: ReopenCampaignUseCase
	) {}

	@Post(':id/reopen')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Повторно открыть кампанию',
		description:
			'Переводит кампанию из статуса CANCELED в статус DRAFT для возможности редактирования и повторного запуска. Доступно только для кампаний в статусе CANCELED.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для повторного открытия',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiResponse({
		status: 200,
		description: 'Кампания успешно переведена в статус DRAFT',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							success: true,
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							previousStatus: 'CANCELED',
							status: 'DRAFT'
						}
					}
				}
			}
		}
	})
	@ApiForbiddenResponse({
		description: 'Повторное открытие невозможно',
		content: {
			'application/json': {
				examples: {
					WrongStatus: {
						summary: 'Недопустимый статус',
						value: {
							statusCode: 403,
							message: 'Доступно только из статуса CANCELED',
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
	async reopen(@Param('id') id: string, @Authorized() user: User) {
		return this.reopenCampaignUseCase.execute(id, user.id)
	}
}
