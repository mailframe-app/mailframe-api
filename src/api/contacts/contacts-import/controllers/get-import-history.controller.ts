import { Controller, Get, Query } from '@nestjs/common'
import {
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import {
	GetImportHistoryQueryDto,
	GetImportHistoryResponseDto
} from '../dtos/get-import-history.dto'
import { GetImportHistoryUsecase } from '../usecase'

@ApiTags('Контакты / Импорт')
@Controller('contacts/import')
export class GetImportHistoryController {
	constructor(
		private readonly getImportHistoryUsecase: GetImportHistoryUsecase
	) {}

	@Get('history')
	@ApiOperation({
		summary: 'История импортов',
		description: 'Возвращает историю импортов контактов с пагинацией'
	})
	@ApiResponse({
		status: 200,
		description: 'История импортов успешно получена',
		type: GetImportHistoryResponseDto
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async get(
		@Query() query: GetImportHistoryQueryDto,
		@Authorized() user: User
	): Promise<GetImportHistoryResponseDto> {
		return this.getImportHistoryUsecase.execute(user.id, query)
	}
}
