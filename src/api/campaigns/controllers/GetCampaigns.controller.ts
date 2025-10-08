import { Controller, Get, Query } from '@nestjs/common'
import {
	ApiOkResponse,
	ApiOperation,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { ListCampaignsQueryDto } from '../dtos/list-campaigns-query.dto'
import { ListCampaignsResponseDto } from '../dtos/list-campaigns-response.dto'
import { GetCampaignsUseCase } from '../usecase/GetCampaigns.usecase'

@ApiTags('Кампании / Черновики и просмотр')
@Controller('campaigns')
export class GetCampaignsController {
	constructor(private readonly getCampaignsUseCase: GetCampaignsUseCase) {}

	@Get()
	@ApiOperation({
		summary: 'Список кампаний',
		description:
			'Список кампаний текущего пользователя. Поддерживает поиск по названию (search), фильтр по статусам (один или несколько), интервал по createdAt, пагинацию (page/limit) и сортировку (sortBy/sortOrder).'
	})
	@ApiQuery({
		name: 'search',
		required: false,
		description: 'Поиск по названию кампании (нечувствительный к регистру)'
	})
	@ApiQuery({
		name: 'status',
		required: false,
		description: 'Фильтр по статусу или массиву статусов',
		enum: ['DRAFT', 'QUEUED', 'SCHEDULED', 'SENDING', 'SENT', 'CANCELED'],
		isArray: true,
		example: ['DRAFT', 'SCHEDULED']
	})
	@ApiQuery({
		name: 'from',
		required: false,
		description: 'Дата начала периода (ISO 8601)',
		example: '2023-01-01T00:00:00Z'
	})
	@ApiQuery({
		name: 'to',
		required: false,
		description: 'Дата окончания периода (ISO 8601)',
		example: '2023-12-31T23:59:59Z'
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
	@ApiQuery({
		name: 'sortBy',
		required: false,
		description: 'Поле для сортировки',
		enum: ['createdAt', 'updatedAt', 'scheduledAt', 'name', 'status'],
		example: 'createdAt'
	})
	@ApiQuery({
		name: 'sortOrder',
		required: false,
		description: 'Порядок сортировки',
		enum: ['asc', 'desc'],
		example: 'desc'
	})
	@ApiOkResponse({
		description: 'Пагинированный список кампаний',
		type: ListCampaignsResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async list(
		@Query() query: ListCampaignsQueryDto,
		@Authorized() user: User
	): Promise<ListCampaignsResponseDto> {
		return this.getCampaignsUseCase.execute(
			user.id,
			query
		) as unknown as ListCampaignsResponseDto
	}
}
