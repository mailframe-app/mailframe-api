import { MfaStatusController } from './mfa-status.controller'
import { MfaVerificationController } from './mfa-verification.controller'
import { RecoveryCodesController } from './recovery-codes.controller'
import { TotpController } from './totp.controller'

export const MFA_CONTROLLERS = [
	MfaStatusController,
	TotpController,
	RecoveryCodesController,
	MfaVerificationController
]
