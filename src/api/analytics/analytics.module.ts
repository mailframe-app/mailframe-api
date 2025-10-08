import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { ANALYTICS_CONTROLLERS } from './controllers'
import { ANALYTICS_PROVIDERS } from './providers/analytics.providers'
import { ANALYTICS_USECASES } from './usecase'

@Module({
	imports: [PrismaModule],
	controllers: ANALYTICS_CONTROLLERS,
	providers: [...ANALYTICS_USECASES, ...ANALYTICS_PROVIDERS]
})
export class AnalyticsModule {}
