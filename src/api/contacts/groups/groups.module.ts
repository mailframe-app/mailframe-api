import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { GROUPS_CONTROLLERS } from './controllers'
import { GROUPS_USECASES } from './usecase'

@Module({
	imports: [PrismaModule],
	controllers: GROUPS_CONTROLLERS,
	providers: GROUPS_USECASES,
	exports: GROUPS_USECASES
})
export class ContactsGroupsModule {}
