import { Controller, Get, Param, Query } from '@nestjs/common'
import {
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetCampaignLogsQueryDto } from '../dtos/get-campaign-logs-query.dto'
import { GetCampaignLogsUseCase } from '../usecase/GetCampaignLogs.usecase'

@ApiTags('Кампании / Логи отправки')
@Controller('campaigns')
export class GetCampaignLogsController {
	constructor(
		private readonly getCampaignLogsUseCase: GetCampaignLogsUseCase
	) {}

	@Get(':id/logs')
	@ApiOperation({
		summary: 'Логи отправки кампании',
		description:
			'Возвращает логи отправки с email получателя, статусом и ошибкой (если есть). Поддерживает фильтрацию по статусу и пагинацию.'
	})
	@ApiQuery({
		name: 'status',
		required: false,
		description: 'Фильтр по статусу',
		enum: ['PENDING', 'SENT', 'FAILED', 'OPENED', 'CLICKED'],
		example: 'FAILED'
	})
	@ApiQuery({
		name: 'page',
		required: false,
		description: 'Номер страницы (начиная с 1)',
		type: Number,
		example: 1
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Количество элементов на странице (1-100)',
		type: Number,
		example: 25
	})
	@ApiResponse({
		status: 200,
		description: 'Логи кампании',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							page: 1,
							limit: 25,
							total: 2,
							items: [
								{
									id: 'log1',
									status: 'FAILED',
									errorMessage: '[HARD] Invalid login',
									sentAt: '2023-09-10T08:30:00Z',
									openedAt: null,
									clickedAt: null,
									email: 'user@example.com'
								},
								{
									id: 'log2',
									status: 'SENT',
									errorMessage: null,
									sentAt: '2023-09-10T08:31:00Z',
									openedAt: '2023-09-10T09:15:00Z',
									clickedAt: '2023-09-10T09:16:30Z',
									email: 'another@example.com'
								}
							]
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async logs(
		@Param('id') id: string,
		@Query() query: GetCampaignLogsQueryDto,
		@Authorized() user: User
	) {
		return this.getCampaignLogsUseCase.execute(id, user.id, query)
	}
}
