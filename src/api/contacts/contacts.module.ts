import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { ContactsStatsModule } from './contact-stats/contacts-stats.module'
import { ContactsBaseModule } from './contacts-base'
import { ContactsBulkModule } from './contacts-bulk/contacts-bulk.module'
import { ContactsImportModule } from './contacts-import/contacts-import.module'
import { ContactFieldsModule } from './fields'
import { ContactsGroupsModule } from './groups'
import { SelectFieldsModule } from './select-fields'

@Module({
	controllers: [],
	providers: [],
	imports: [
		PrismaModule,
		ContactsGroupsModule,
		ContactsBulkModule,
		ContactsImportModule,
		ContactFieldsModule,
		ContactsBaseModule,
		SelectFieldsModule,
		ContactsStatsModule
	]
})
export class ContactsModule {}
