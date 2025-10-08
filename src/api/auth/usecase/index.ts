import { PasswordResetUsecase } from './PasswordReset.usecase'
import { RegisterUsecase } from './Register.usecase'
import { RequestPasswordResetUsecase } from './RequestPasswordReset.usecase'

export const USECASES = [
	RegisterUsecase,
	PasswordResetUsecase,
	RequestPasswordResetUsecase
]
