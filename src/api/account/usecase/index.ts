import { ChangePasswordUsecase } from './ChangePassword.usecase'
import { EmailVerificationUsecase } from './EmailVerification.usecase'
import { VerifyEmailUsecase } from './VerifyEmail.usecase'

export const USECASES = [
	VerifyEmailUsecase,
	EmailVerificationUsecase,
	ChangePasswordUsecase
]
