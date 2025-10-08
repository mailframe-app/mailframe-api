import { CreateSmtpSettingsUsecase } from './CreateSmtpSettings.usecase'
import { DeleteSmtpSettingsUsecase } from './DeleteSmtpSettings.usecase'
import { GetSmtpSettingsUsecase } from './GetSmtpSettings.usecase'
import { TestSmtpSettingsUsecase } from './TestSmtpSettings.usecase'
import { UpdateSmtpSettingsUsecase } from './UpdateSmtpSettings.usecase'

export const USECASES = [
	CreateSmtpSettingsUsecase,
	DeleteSmtpSettingsUsecase,
	GetSmtpSettingsUsecase,
	TestSmtpSettingsUsecase,
	UpdateSmtpSettingsUsecase
]
