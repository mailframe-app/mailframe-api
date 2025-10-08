import 'http'

import type { User } from '@/generated/client'

declare global {
	namespace Express {
		interface Request {
			user?: User
			traceId?: string
		}
	}
}

declare module 'http' {
	interface IncomingHttpHeaders {
		'x-session-token'?: string
	}
}
