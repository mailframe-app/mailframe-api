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

import { GetCampaignStatsQueryDto } from '../dtos/get-campaign-stats-query.dto'
import { GetCampaignStatsUseCase } from '../usecase/GetCampaignStats.usecase'

@ApiTags('Кампании / Статистика')
@Controller('campaigns')
export class GetCampaignStatsController {
	constructor(
		private readonly getCampaignStatsUseCase: GetCampaignStatsUseCase
	) {}

	@Get(':id/stats')
	@ApiOperation({
		summary: 'Статистика кампании',
		description:
			'Возвращает агрегированную статистику кампании, включая топ ошибок по FAILED логам. Содержит данные по количеству получателей, отправленных писем, открытий и кликов.'
	})
	@ApiQuery({
		name: 'errorsLimit',
		required: false,
		type: Number,
		description: 'Лимит топ-ошибок (1..50)',
		example: 5
	})
	@ApiResponse({
		status: 200,
		description: 'Статистика кампании',
		content: {
			'application/json': {
				examples: {
					Ok: {
						value: {
							campaignId: '8579cab0-d9fd-4827-8085-abfcf0a53e4d',
							recipientsCount: 1000,
							sentCount: 950,
							failedCount: 50,
							opensCount: 500,
							clicksCount: 200,
							unsubscribesCount: 5,
							createdAt: '2023-09-10T08:00:00Z',
							updatedAt: '2023-09-10T09:30:00Z',
							errorsTop: [
								{
									message: '[HARD] Invalid login',
									count: 20,
									share: 0.4,
									lastAt: '2023-09-10T08:45:00Z'
								},
								{
									message: '[SOFT] Mailbox full',
									count: 15,
									share: 0.3,
									lastAt: '2023-09-10T08:50:00Z'
								},
								{
									message: '[HARD] Domain not found',
									count: 10,
									share: 0.2,
									lastAt: '2023-09-10T08:40:00Z'
								},
								{
									message: 'Connection timeout',
									count: 5,
									share: 0.1,
									lastAt: '2023-09-10T08:55:00Z'
								}
							]
						}
					},
					NoErrors: {
						summary: 'Кампания без ошибок',
						value: {
							campaignId: 'a1b2c3d4-e5f6-4827-8085-abfcf0a53e4d',
							recipientsCount: 500,
							sentCount: 500,
							failedCount: 0,
							opensCount: 350,
							clicksCount: 150,
							unsubscribesCount: 2,
							createdAt: '2023-09-15T10:00:00Z',
							updatedAt: '2023-09-15T10:30:00Z',
							errorsTop: []
						}
					}
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async stats(
		@Param('id') id: string,
		@Authorized() user: User,
		@Query() query: GetCampaignStatsQueryDto
	) {
		return this.getCampaignStatsUseCase.execute(
			id,
			user.id,
			query.errorsLimit ?? 5
		)
	}
}
