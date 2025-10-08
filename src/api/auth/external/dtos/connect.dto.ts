import { ApiProperty } from '@nestjs/swagger'

export class ExternalConnectResponse {
	@ApiProperty({
		description:
			'URL для авторизации через внешний провайдер (например, Google, Yandex)',
		example:
			'https://auth.example.com/oauth/authorize?client_id=xyz123&redirect_uri=https://example.com/callback'
	})
	public url: string
}
