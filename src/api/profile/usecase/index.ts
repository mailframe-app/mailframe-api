import { ProfileUsecase } from './Profile/Profile.usecase'
import { UpdateOnboardingUsecase } from './UpdateOnboarding/UpdateOnboarding.usecase'
import { UpdateProfileUsecase } from './UpdateProfile/UpdateProfile.usecase'
import { UpdateThemeUsecase } from './UpdateTheme/UpdateTheme.usecase'
import { UploadAvatarUsecase } from './UploadAvatar/UploadAvatar.usecase'

export const USECASES = [
	ProfileUsecase,
	UpdateProfileUsecase,
	UpdateOnboardingUsecase,
	UpdateThemeUsecase,
	UploadAvatarUsecase
]
