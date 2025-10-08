import { Module } from '@nestjs/common'

import { ACCOUNT_CONTROLLERS } from './controllers'
import { USECASES } from './usecase'

@Module({
	controllers: [...ACCOUNT_CONTROLLERS],
	providers: [...USECASES],
	exports: [...USECASES]
})
export class AccountModule {}
