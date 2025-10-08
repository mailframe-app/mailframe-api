import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common'
import {
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { ExternalStatusResponse } from '../dtos'
import { ExternalService } from '../external.service'

@ApiTags('Аутентификация через внешние сервисы')
@Controller('auth/external')
export class ExternalStatusController {
	public constructor(private readonly externalService: ExternalService) {}

	@ApiOperation({
		summary: 'Статус внешних аккаунтов',
		description: `
**Назначение:** Возвращает статус подключения внешних аккаунтов для текущего пользователя.

**Возвращаемые данные:**
- \`google\` - подключен ли аккаунт Google
- \`yandex\` - подключен ли аккаунт Yandex

**Требования:**
- Пользователь должен быть авторизован
`
	})
	@ApiOkResponse({
		description: 'Статус подключения внешних аккаунтов',
		type: ExternalStatusResponse,
		content: {
			'application/json': {
				example: {
					google: true,
					yandex: false
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Get()
	@HttpCode(HttpStatus.OK)
	public async fetchStatus(@Authorized() user: User) {
		return this.externalService.fetchStatus(user)
	}
}
