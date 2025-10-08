import { Module } from '@nestjs/common'

import { ContactFieldsModule } from '../fields'

import { CONTROLLERS } from './controllers'
import { BASE_USECASES } from './usecase'

@Module({
	imports: [ContactFieldsModule],
	controllers: CONTROLLERS,
	providers: BASE_USECASES,
	exports: BASE_USECASES
})
export class ContactsBaseModule {}
