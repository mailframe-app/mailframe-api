import { ClickRedirectController } from './ClickRedirect.controller'
import { OpenPixelController } from './OpenPixel.controller'
import { UnsubscribeController } from './Unsubscribe.controller'

export const TRACK_CONTROLLERS = [
	OpenPixelController,
	ClickRedirectController,
	UnsubscribeController
]
