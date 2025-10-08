import { Module } from '@nestjs/common'

import { EncryptionModule } from '@/libs/encryption/encryption.module'

import { SETTINGS_CONTROLLERS } from './controllers'
import { USECASES } from './usecase'

@Module({
	imports: [EncryptionModule],
	controllers: [...SETTINGS_CONTROLLERS],
	providers: [...USECASES],
	exports: [...USECASES]
})
export class SettingsModule {}
