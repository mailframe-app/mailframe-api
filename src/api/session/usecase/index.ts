import { CloseAllSessionsUsecase } from './CloseAllSessions/CloseAllSessions.usecase'
import { CloseSessionUsecase } from './CloseSession/CloseSession.usecase'
import { GetAllSessionsUsecase } from './GetAllSessions/GetAllSessions.usecase'
import { LoginUsecase } from './login/login.usecase'
import { LogoutUsecase } from './logout/logout.usecase'

export const USECASES = [
	LoginUsecase,
	LogoutUsecase,
	GetAllSessionsUsecase,
	CloseAllSessionsUsecase,
	CloseSessionUsecase
]
