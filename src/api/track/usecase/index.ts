import { ClickRedirectUseCase } from './ClickRedirect.usecase'
import { OpenPixelUseCase } from './OpenPixel.usecase'
import { UnsubscribeUseCase } from './Unsubscribe.usecase'

export const TRACK_USECASES = [
	OpenPixelUseCase,
	ClickRedirectUseCase,
	UnsubscribeUseCase
]
