import { DisableTotpUsecase } from './DisableTotp/DisableTotp.usecase'
import { EnableTotpUsecase } from './EnableTotp/EnableTotp.usecase'
import { FetchMfaStatusUsecase } from './FetchMfaStatus/FetchMfaStatus.usecase'
import { FetchRecoveryCodesUsecase } from './FetchRecoveryCodes/FetchRecoveryCodes.usecase'
import { GenerateTotpSecretUsecase } from './GenerateTotpSecret/GenerateTotpSecret.usecase'
import { RegenerateRecoveryCodesUsecase } from './RegenerateRecoveryCodes/RegenerateRecoveryCodes.usecase'
import { VerifyMfaUsecase } from './VerifyMfa/VerifyMfa.usecase'

export const USECASES = [
	FetchMfaStatusUsecase,
	FetchRecoveryCodesUsecase,
	RegenerateRecoveryCodesUsecase,
	EnableTotpUsecase,
	GenerateTotpSecretUsecase,
	DisableTotpUsecase,
	VerifyMfaUsecase
]
