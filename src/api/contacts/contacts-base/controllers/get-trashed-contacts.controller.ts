import { Controller, Get, Query } from '@nestjs/common'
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

import { GetContactsQueryDto, GetTrashedContactsResponseDto } from '../dtos'
import { GetTrashedContactsUsecase } from '../usecase/GetTrashed/GetTrashedContacts.usecase'

@ApiTags('Контакты / Корзина')
@Controller('contacts/trash')
@ApiExtraModels(GetTrashedContactsResponseDto)
export class GetTrashedContactsController {
	constructor(
		private readonly getTrashedUsecase: GetTrashedContactsUsecase
	) {}

	@Get()
	@ApiOperation({
		summary: 'Получение списка контактов из корзины',
		description: `
**Назначение:** Возвращает список контактов, которые были перемещены в корзину (мягкое удаление).

**Как использовать:**
- Поддерживает пагинацию (\`page\`, \`limit\`).
- Поддерживает поиск по email (\`search\`).
- Поддерживает сортировку по дате удаления (\`sortBy\`, \`sortOrder\`).
`
	})
	@ApiResponse({
		status: 200,
		description: 'Список контактов из корзины успешно получен',
		type: GetTrashedContactsResponseDto
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getTrashedContacts(
		@Query() query: GetContactsQueryDto,
		@Authorized() user: User
	): Promise<GetTrashedContactsResponseDto> {
		return await this.getTrashedUsecase.execute(user.id, query)
	}
}
