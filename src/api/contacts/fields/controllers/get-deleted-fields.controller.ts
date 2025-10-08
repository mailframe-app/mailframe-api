import { Controller, Get } from '@nestjs/common'
import {
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import { GetDeletedFieldsResponseDto } from '../dtos'
import { GetDeletedFieldsUsecase } from '../usecase/GetDeletedFields/GetDeletedFields.usecase'

@ApiTags('Контакты / Поля контактов')
@Controller('contacts/fields')
export class GetDeletedFieldsController {
	constructor(
		private readonly getDeletedFieldsUsecase: GetDeletedFieldsUsecase
	) {}

	@Get('deleted')
	@ApiOperation({
		summary: 'Получение списка удаленных полей',
		description: `
**Назначение:** Возвращает список мягко удаленных полей пользователя для возможности восстановления.

**Как это работает:**
1. Получает все поля пользователя с isDeleted: true
2. Сортирует по deletedAt в убывающем порядке (сначала недавно удаленные)
3. Возвращает полную информацию о полях включая дату удаления

**Применение:** Управление удаленными полями, восстановление случайно удаленных полей.
`
	})
	@ApiOkResponse({
		description: 'Список удаленных полей успешно получен',
		type: GetDeletedFieldsResponseDto,
		content: {
			'application/json': {
				example: {
					success: true,
					deletedFields: [
						{
							id: 'field-uuid-123',
							name: 'Старое поле',
							key: 'oldField',
							fieldType: 'TEXT',
							isRequired: false,
							isSystem: false,
							sortOrder: 5,
							columnWidth: 150,
							fieldMetadata: null,
							deletedAt: '2024-01-15T10:30:00.000Z',
							createdAt: '2024-01-10T14:20:00.000Z'
						}
					]
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getDeletedFields(
		@Authorized() user: User
	): Promise<GetDeletedFieldsResponseDto> {
		return await this.getDeletedFieldsUsecase.execute(user.id)
	}
}
