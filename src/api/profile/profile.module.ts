import { Module } from '@nestjs/common'

import { StorageModule } from '@/core/storage/storage.module'

import { PROFILE_CONTROLLERS } from './controllers'
import { USECASES } from './usecase'

@Module({
	imports: [StorageModule],
	controllers: [...PROFILE_CONTROLLERS],
	providers: [...USECASES],
	exports: [...USECASES]
})
export class ProfileModule {}
