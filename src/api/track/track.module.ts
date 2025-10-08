import { Module } from '@nestjs/common'

import { PrismaModule } from '@/core/prisma/prisma.module'

import { TRACK_CONTROLLERS } from './controllers'
import { TrackingImageService } from './services/tracking-image.service'
import { TRACK_USECASES } from './usecase'

@Module({
	imports: [PrismaModule],
	controllers: TRACK_CONTROLLERS,
	providers: [...TRACK_USECASES, TrackingImageService]
})
export class TrackModule {}
