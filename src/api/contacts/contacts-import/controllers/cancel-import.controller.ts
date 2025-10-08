import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import {
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { CancelImportResponseDto } from '../dtos'
import { CancelImportUsecase } from '../usecase'

@ApiTags('Контакты / Импорт')
@Controller('contacts/import')
export class CancelImportController {
	constructor(private readonly cancelImportUsecase: CancelImportUsecase) {}

	@Post(':id/cancel')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Отмена импорта',
		description: 'Отменяет запущенный процесс импорта контактов'
	})
	@ApiParam({
		name: 'id',
		description: 'ID сессии импорта',
		example: 'clxnmopd6000008l4hy25b22r'
	})
	@ApiResponse({
		status: 200,
		description: 'Импорт успешно отменен',
		type: CancelImportResponseDto
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async cancel(
		@Param('id') importId: string,
		@Authorized() user: User
	): Promise<CancelImportResponseDto> {
		return this.cancelImportUsecase.execute(user.id, importId)
	}
}
