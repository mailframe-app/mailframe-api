import { ExternalConnectionController } from './external-connection.controller'
import { ExternalLoginController } from './external-login.controller'
import { ExternalStatusController } from './external-status.controller'

export const EXTERNAL_CONTROLLERS = [
	ExternalStatusController,
	ExternalLoginController,
	ExternalConnectionController
]
