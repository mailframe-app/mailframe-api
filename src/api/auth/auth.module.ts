import { Module } from '@nestjs/common'

import { ContactFieldsModule } from '@/api/contacts/fields/fields.module'
import { UsersModule } from '@/api/users/users.module'

import { AUTH_CONTROLLERS } from './controllers'
import { ExternalModule } from './external/external.module'
import { MfaModule } from './mfa/mfa.module'
import { USECASES } from './usecase'

@Module({
	imports: [ExternalModule, MfaModule, ContactFieldsModule, UsersModule],
	controllers: [...AUTH_CONTROLLERS],
	providers: [...USECASES],
	exports: [...USECASES]
})
export class AuthModule {}
