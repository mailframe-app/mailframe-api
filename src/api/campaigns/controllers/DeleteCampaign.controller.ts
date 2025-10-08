import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
	ApiForbiddenResponse,
	ApiNoContentResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { DeleteCampaignUseCase } from '../usecase/DeleteCampaign.usecase'

@ApiTags('Кампании / Черновики и просмотр')
@Controller('campaigns')
export class DeleteCampaignController {
	constructor(
		private readonly deleteCampaignUseCase: DeleteCampaignUseCase
	) {}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удалить кампанию',
		description:
			'Полностью удаляет кампанию и все связанные с ней данные (логи отправки и аналитику). Доступно только для кампаний в статусах DRAFT и CANCELED. Действие необратимо.'
	})
	@ApiParam({
		name: 'id',
		description: 'ID кампании для удаления',
		type: String,
		example: '8579cab0-d9fd-4827-8085-abfcf0a53e4d'
	})
	@ApiNoContentResponse({ description: 'Кампания успешно удалена' })
	@ApiForbiddenResponse({
		description: 'Удаление невозможно',
		content: {
			'application/json': {
				examples: {
					WrongStatus: {
						summary: 'Недопустимый статус',
						value: {
							statusCode: 403,
							message: 'Удаление недоступно из статуса SENT',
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
	async delete(@Param('id') id: string, @Authorized() user: User) {
		await this.deleteCampaignUseCase.execute(id, user.id)
	}
}
