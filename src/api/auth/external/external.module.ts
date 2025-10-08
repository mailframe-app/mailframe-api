import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'

import { OAuthModule } from '@/api/oauth/oauth.module'
import { UsersModule } from '@/api/users/users.module'
import { getOAuthConfig } from '@/config/oauth.config'

import { EXTERNAL_CONTROLLERS } from './controllers'
import { ExternalService } from './external.service'

@Module({
	imports: [
		OAuthModule.forRootAsync({
			imports: [ConfigModule],
			useFactory: getOAuthConfig,
			inject: [ConfigService]
		}),
		UsersModule
	],
	controllers: [...EXTERNAL_CONTROLLERS],
	providers: [ExternalService]
})
export class ExternalModule {}
