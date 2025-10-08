import {
	CallHandler,
	ExecutionContext,
	HttpException,
	Injectable,
	NestInterceptor
} from '@nestjs/common'
import { Request } from 'express'
import { PinoLogger } from 'nestjs-pino'
import { Counter } from 'prom-client'
import { Observable, throwError } from 'rxjs'
import { catchError, tap } from 'rxjs/operators'

import { safeRedact } from '../utils/masking.util'

const SLOW_REQUEST_THRESHOLD = 1000 // мс

const requestCount = new Counter({
	name: 'http_requests_total',
	help: 'Total HTTP requests',
	labelNames: ['method', 'route', 'status']
})
const errorCount = new Counter({
	name: 'http_errors_total',
	help: 'Total HTTP errors',
	labelNames: ['method', 'route', 'status']
})
const slowCount = new Counter({
	name: 'http_slow_requests_total',
	help: 'Total slow HTTP requests',
	labelNames: ['method', 'route']
})

@Injectable()
export class LogInterceptor implements NestInterceptor {
	constructor(private readonly logger: PinoLogger) {}

	/**
	 * Логгирует запрос, ответ, ошибки, время выполнения, traceId и headers.
	 * @param context - ExecutionContext NestJS
	 * @param next - CallHandler для продолжения цепочки
	 * @returns Observable<any>
	 */
	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		const req = context.switchToHttp().getRequest<Request>()
		const body = safeRedact(req.body)
		const params = safeRedact(req.params)
		const query = safeRedact(req.query)
		const headers = safeRedact(req.headers)
		const method = req.method
		const url = req.originalUrl || req.url
		const start = Date.now()
		this.logger.debug(
			{ body, params, query, headers },
			`[${method}] ${url} - request`
		)
		return next.handle().pipe(
			tap(data => {
				const duration = Date.now() - start
				const status = req.res?.statusCode || 200
				requestCount.inc({ method, route: url, status })
				if (duration > SLOW_REQUEST_THRESHOLD) {
					slowCount.inc({ method, route: url })
					this.logger.warn(
						{ result: safeRedact(data), duration },
						`[${method}] ${url} - slow response`
					)
				} else {
					this.logger.debug(
						{ result: safeRedact(data), duration },
						`[${method}] ${url} - response`
					)
				}
			}),
			catchError((err: unknown) => {
				let status = 500
				let message = 'Internal server error'
				let stack: string | undefined = undefined

				if (err instanceof HttpException) {
					status = err.getStatus()
					message = err.message
					stack = err.stack
				} else if (err instanceof Error) {
					message = err.message
					stack = err.stack
					if (typeof err === 'object' && err !== null) {
						if (
							'status' in err &&
							typeof (err as { status: unknown }).status ===
								'number'
						) {
							status = (err as { status: number }).status
						} else if (
							'statusCode' in err &&
							typeof (err as { statusCode: unknown })
								.statusCode === 'number'
						) {
							status = (err as { statusCode: number }).statusCode
						}
					}
				}

				requestCount.inc({ method, route: url, status })
				errorCount.inc({ method, route: url, status })
				this.logger.error(
					{
						error: message,
						stack,
						body,
						params,
						query,
						headers,
						method,
						url,
						traceId: req.traceId
					},
					`[${method}] ${url} - error`
				)
				return throwError(() => err)
			})
		)
	}
}
