import { Controller, HttpCode, HttpStatus, Param, Patch } from '@nestjs/common'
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

import { RestoreContactResponseDto } from '../dtos'
import { RestoreContactUsecase } from '../usecase/RestoreContact/RestoreContact.usecase'

@ApiTags('Контакты / Корзина')
@Controller('contacts/trash')
@ApiExtraModels(RestoreContactResponseDto)
export class RestoreContactController {
	constructor(
		private readonly restoreContactUsecase: RestoreContactUsecase
	) {}

	@Patch(':id/restore')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Восстановление контакта из корзины',
		description: `
**Назначение:** Восстанавливает контакт из корзины, делая его снова активным.

**Как работает:**
1. Находит контакт в корзине по ID.
2. Устанавливает флаг \`isDeleted = false\` и сбрасывает \`deletedAt\`.
3. Контакт снова появляется в основном списке.
`
	})
	@ApiResponse({
		status: 200,
		description: 'Контакт успешно восстановлен',
		type: RestoreContactResponseDto
	})
	@ApiResponse({
		status: 404,
		description: 'Контакт в корзине не найден'
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async restoreContact(
		@Param('id') contactId: string,
		@Authorized() user: User
	): Promise<RestoreContactResponseDto> {
		return await this.restoreContactUsecase.execute(user.id, contactId)
	}
}
