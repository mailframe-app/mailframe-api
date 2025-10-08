import { Injectable, NestMiddleware } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'

@Injectable()
export class TraceIdMiddleware implements NestMiddleware {
	use(req: Request, res: Response, next: NextFunction) {
		req.traceId = (req.headers['x-request-id'] as string) || uuidv4()
		res.setHeader('x-request-id', req.traceId)
		next()
	}
}
