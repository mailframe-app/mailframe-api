import { Module } from '@nestjs/common'

import { BULK_CONTROLLERS } from './controllers'
import { BULK_USECASES } from './usecase'

@Module({
	controllers: BULK_CONTROLLERS,
	providers: BULK_USECASES,
	exports: BULK_USECASES
})
export class ContactsBulkModule {}
