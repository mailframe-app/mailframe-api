import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { ContactLogsController } from './controllers/ContactLogs.controller'
import { ContactStatsController } from './controllers/ContactStats.controller'
import { GetContactEmailLogsUseCase } from './usecase/GetContactEmailLogs.usecase'
import { GetContactEmailStatsUseCase } from './usecase/GetContactEmailStats.usecase'

@Module({
	imports: [PrismaModule],
	controllers: [ContactStatsController, ContactLogsController],
	providers: [GetContactEmailStatsUseCase, GetContactEmailLogsUseCase]
})
export class ContactsStatsModule {}
