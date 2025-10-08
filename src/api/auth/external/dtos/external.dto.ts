import { ApiProperty } from '@nestjs/swagger'

export class ExternalStatusResponse {
	@ApiProperty({
		description: 'Указывает, подключен ли аккаунт Yandex',
		example: true
	})
	public yandex: boolean

	@ApiProperty({
		description: 'Указывает, подключен ли аккаунт Google',
		example: false
	})
	public google: boolean
}
