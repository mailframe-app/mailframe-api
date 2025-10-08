import { Module } from '@nestjs/common'

import { FIELDS_CONTROLLERS } from './controllers'
import { FieldsMaintenanceService } from './fields-maintenance.service'
import { FIELDS_USERCASE } from './usecase'

@Module({
	controllers: [...FIELDS_CONTROLLERS],
	providers: [...FIELDS_USERCASE, FieldsMaintenanceService],
	exports: [...FIELDS_USERCASE]
})
export class ContactFieldsModule {}
