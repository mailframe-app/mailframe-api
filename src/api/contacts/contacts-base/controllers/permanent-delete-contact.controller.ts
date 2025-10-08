import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import {
	ApiExtraModels,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { DeleteContactResponseDto } from '../dtos'
import { PermanentDeleteContactUsecase } from '../usecase/PermanentDeleteContact/PermanentDeleteContact.usecase'

@ApiTags('Контакты / Корзина')
@Controller('contacts/trash')
@ApiExtraModels(DeleteContactResponseDto)
export class PermanentDeleteContactController {
	constructor(
		private readonly permanentDeleteUsecase: PermanentDeleteContactUsecase
	) {}

	@Delete(':id')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Окончательное удаление контакта',
		description: `
**ВНИМАНИЕ: ЭТО НЕОБРАТИМАЯ ОПЕРАЦИЯ!**

**Назначение:** Полностью и навсегда удаляет контакт из базы данных.

**Как работает:**
1. Находит контакт в корзине по ID.
2. Физически удаляет запись о контакте и все связанные с ним данные.
`
	})
	@ApiResponse({
		status: 200,
		description: 'Контакт успешно удален навсегда',
		type: DeleteContactResponseDto
	})
	@ApiResponse({
		status: 404,
		description: 'Контакт в корзине не найден'
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async permanentDelete(
		@Param('id') contactId: string,
		@Authorized() user: User
	): Promise<DeleteContactResponseDto> {
		return await this.permanentDeleteUsecase.execute(user.id, contactId)
	}
}
