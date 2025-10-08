import { Controller, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common'
import {
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import type { User } from '@/generated/client'

import { FetchRecoveryCodesUsecase } from '../usecase/FetchRecoveryCodes/FetchRecoveryCodes.usecase'
import { RegenerateRecoveryCodesUsecase } from '../usecase/RegenerateRecoveryCodes/RegenerateRecoveryCodes.usecase'

@ApiTags('Двухфакторная аутентификация')
@Controller('auth/mfa/recovery')
export class RecoveryCodesController {
	public constructor(
		private readonly fetchRecoveryCodesUsecase: FetchRecoveryCodesUsecase,
		private readonly regenerateRecoveryCodesUsecase: RegenerateRecoveryCodesUsecase
	) {}

	@ApiOperation({
		summary: 'Получить коды восстановления',
		description: `
**Назначение:** Возвращает список действующих кодов восстановления для аккаунта.

**Возвращаемые данные:**
- Массив кодов восстановления в формате "XXXXX-XXXXX"
- Каждый код можно использовать только один раз
- Пустой массив, если коды не созданы

**Требования:**
- Пользователь должен быть авторизован
- Многофакторная аутентификация должна быть настроена
`
	})
	@ApiOkResponse({
		description: 'Список кодов восстановления',
		type: [String],
		content: {
			'application/json': {
				example: [
					'73e8d-67c78',
					'b9f42-1c3d5',
					'5f732-e80a9',
					'21c98-4fd72',
					'9a7e3-b6c51',
					'3d47f-8e92a',
					'c6b83-7a91d',
					'f5e27-d34a8',
					'8d27c-a95e1',
					'1a3b9-7c6e2',
					'4f8a1-b3e27',
					'7d2c9-e5a18'
				]
			}
		}
	})
	@ApiNotFoundResponse({
		description: 'Многофакторная аутентификация не включена',
		content: {
			'application/json': {
				example: {
					statusCode: 404,
					message:
						'Многофакторная аутентификация не включена для этого пользователя',
					error: 'Not Found'
				}
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Get()
	@HttpCode(HttpStatus.OK)
	public async fetchRecovery(@Authorized() user: User) {
		return this.fetchRecoveryCodesUsecase.execute(user)
	}

	@ApiOperation({
		summary: 'Перегенерировать коды восстановления',
		description: `
**Назначение:** Создает новый набор кодов восстановления, заменяя все существующие.

**Важно:** 
- Все ранее созданные коды становятся недействительными
- Новые коды сразу готовы к использованию
- Операция необратима

**Требования:**
- Пользователь должен быть авторизован
`
	})
	@ApiOkResponse({
		description: 'Новый список кодов восстановления',
		type: [String],
		content: {
			'application/json': {
				example: [
					'45d92-7c1e8',
					'f9a76-3b5c2',
					'1e8d3-a7b92',
					'c5e83-9f47a',
					'8b3d9-2e74c',
					'6f27a-9c35e',
					'd8e92-4a17b',
					'3a7d1-b8e52',
					'7c49e-5d38a',
					'2b58f-6e93c',
					'9f6c2-d4e71',
					'5a8b3-e1c74'
				]
			}
		}
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	@Patch()
	@HttpCode(HttpStatus.OK)
	public async regenerateRecovery(@Authorized() user: User) {
		return this.regenerateRecoveryCodesUsecase.execute(user)
	}
}
