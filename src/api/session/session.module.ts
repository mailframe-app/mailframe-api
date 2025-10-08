import { Module } from '@nestjs/common'

import { SESSION_CONTROLLERS } from './controllers'
import { SessionService } from './session.service'
import { USECASES } from './usecase'

@Module({
	controllers: [...SESSION_CONTROLLERS],
	providers: [SessionService, ...USECASES],
	exports: [SessionService, ...USECASES]
})
export class SessionModule {}
