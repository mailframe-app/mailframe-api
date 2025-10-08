import {
	ArgumentsHost,
	Catch,
	ExceptionFilter,
	HttpException,
	HttpStatus
} from '@nestjs/common'
import { Request, Response } from 'express'
import { PinoLogger } from 'nestjs-pino'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
	constructor(private readonly logger: PinoLogger) {}

	catch(exception: any, host: ArgumentsHost) {
		const ctx = host.switchToHttp()
		const request = ctx.getRequest<Request>()
		const response = ctx.getResponse<Response>()

		const status =
			exception instanceof HttpException
				? exception.getStatus()
				: HttpStatus.INTERNAL_SERVER_ERROR

		/* eslint-disable @typescript-eslint/no-unsafe-assignment, no-prototype-builtins */

		this.logger.error(
			{
				errorType: exception.constructor?.name || 'Error',
				originalMessage: exception.message,
				responseObject:
					exception instanceof HttpException
						? exception.getResponse()
						: undefined,
				stack: exception.stack,
				path: request.url,
				traceId: request.traceId,
				statusCode: status
			},
			`Exception caught by AllExceptionsFilter`
		)

		let responseBody: any

		if (exception instanceof HttpException) {
			const excResponse = exception.getResponse()
			if (typeof excResponse === 'string') {
				responseBody = {
					statusCode: status,
					error:
						exception.name ||
						exception.constructor?.name ||
						'HttpException',
					message: excResponse
				}
			} else {
				const responseObject = excResponse as any
				responseBody = {
					...(typeof responseObject === 'object' &&
					responseObject !== null
						? responseObject
						: {}),
					statusCode: status,
					error:
						typeof responseObject === 'object' &&
						responseObject !== null &&
						responseObject.hasOwnProperty('error')
							? responseObject.error
							: exception.name ||
								exception.constructor?.name ||
								'HttpException',
					message:
						typeof responseObject === 'object' &&
						responseObject !== null &&
						responseObject.hasOwnProperty('message')
							? responseObject.message
							: exception.message
				}
			}
		} else {
			responseBody = {
				statusCode: status,
				error: exception.constructor?.name || 'InternalServerError',
				message: 'Internal server error'
			}
		}

		responseBody.timestamp = new Date().toISOString()
		responseBody.path = request.url
		if (request.traceId) {
			responseBody.traceId = request.traceId
		}
		if (process.env.NODE_ENV === 'development' && exception.stack) {
			responseBody.stack = exception.stack
		}

		response.status(status).json(responseBody)
	}
}
/* eslint-enable */
