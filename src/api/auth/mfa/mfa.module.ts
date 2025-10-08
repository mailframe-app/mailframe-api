import { Module } from '@nestjs/common'

import { MFA_CONTROLLERS } from './controllers'
import { USECASES } from './usecase'

@Module({
	controllers: [...MFA_CONTROLLERS],
	providers: [...USECASES],
	exports: [...USECASES]
})
export class MfaModule {}
