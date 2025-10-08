import { ApiProperty } from '@nestjs/swagger'

export class MfaStatusResponse {
	@ApiProperty({
		description: 'Статус двухфакторной аутентификации',
		example: true
	})
	public totpMfa: boolean

	@ApiProperty({
		description: 'Статус кодов восстановления двухфакторной аутентификации',
		example: true
	})
	public recoveryActive: boolean
}
