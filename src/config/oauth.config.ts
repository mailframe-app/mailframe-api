import { ConfigService } from '@nestjs/config'

import type { OAuthOptions } from '@/api/oauth/oauth.constants'
import { GoogleProvider, YandexProvider } from '@/api/oauth/providers'

export function getOAuthConfig(configService: ConfigService): OAuthOptions {
	return {
		baseUrl: configService.getOrThrow<string>('APPLICATION_URL'),
		services: [
			new GoogleProvider({
				clientId: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
				clientSecret: configService.getOrThrow<string>(
					'GOOGLE_CLIENT_SECRET'
				),
				scopes: ['email', 'profile']
			}),
			new YandexProvider({
				clientId: configService.getOrThrow<string>('YANDEX_CLIENT_ID'),
				clientSecret: configService.getOrThrow<string>(
					'YANDEX_CLIENT_SECRET'
				),
				scopes: ['login:email', 'login:avatar', 'login:info']
			})
		]
	}
}
