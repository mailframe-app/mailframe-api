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

import { MfaStatusResponse } from '../dtos'
import { FetchMfaStatusUsecase } from '../usecase/FetchMfaStatus/FetchMfaStatus.usecase'

@ApiTags('Двухфакторная аутентификация')
@Controller('auth/mfa')
export class MfaStatusController {
	public constructor(
		private readonly fetchMfaStatusUsecase: FetchMfaStatusUsecase
	) {}

	@ApiOperation({
		summary: 'Статус двухфакторной аутентификации',
		description: `
**Назначение:** Получает текущий статус настроек двухфакторной аутентификации для пользователя.

**Возвращаемые данные:**
- \`totpMfa\` - включена ли TOTP аутентификация
- \`recoveryActive\` - доступны ли коды восстановления

**Требования:**
- Пользователь должен быть авторизован
`
	})
	@ApiOkResponse({
		description: 'Текущий статус двухфакторной аутентификации',
		type: MfaStatusResponse,
		content: {
			'application/json': {
				example: {
					totpMfa: true,
					recoveryActive: true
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
		return this.fetchMfaStatusUsecase.execute(user)
	}
}
