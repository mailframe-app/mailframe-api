import { Controller, Get, Param } from '@nestjs/common'
import {
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { ImportStatusResponseDto } from '../dtos'
import { GetImportStatusUsecase } from '../usecase'

@ApiTags('Контакты / Импорт')
@Controller('contacts/import')
export class GetImportStatusController {
	constructor(
		private readonly getImportStatusUsecase: GetImportStatusUsecase
	) {}

	@Get(':id/status')
	@ApiOperation({
		summary: 'Статус импорта',
		description: 'Возвращает текущий статус и прогресс импорта контактов'
	})
	@ApiParam({
		name: 'id',
		description: 'ID сессии импорта',
		example: 'clxnmopd6000008l4hy25b22r'
	})
	@ApiResponse({
		status: 200,
		description: 'Статус импорта успешно получен',
		type: ImportStatusResponseDto
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	get(@Param('id') importId: string, @Authorized() user: User) {
		return this.getImportStatusUsecase.execute(user.id, importId)
	}
}
