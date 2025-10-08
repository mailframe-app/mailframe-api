import { Module } from '@nestjs/common'

import { SelectFieldsController } from './select-fields.controller'
import { SELECT_USECASES } from './usecase'

@Module({
	controllers: [SelectFieldsController],
	providers: [...SELECT_USECASES],
	exports: [...SELECT_USECASES]
})
export class SelectFieldsModule {}
