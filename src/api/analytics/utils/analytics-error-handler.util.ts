import {
	BadRequestException,
	Injectable,
	InternalServerErrorException,
	Logger
} from '@nestjs/common'

/**
 * Централизованный обработчик ошибок для модуля аналитики
 */
@Injectable()
export class AnalyticsErrorHandler {
	private readonly logger = new Logger(AnalyticsErrorHandler.name)

	/**
	 * Обрабатывает ошибку при получении аналитических данных
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 * @param defaultMessage - сообщение по умолчанию, если ошибка не распознана
	 * @throws BadRequestException или InternalServerErrorException
	 */
	public handleError(
		error: any,
		context: Record<string, any>,
		defaultMessage = 'Error processing analytics request'
	): never {
		this.logger.error(`${defaultMessage}: ${error.message || error}`, {
			error: error.stack || error,
			context
		})

		if (error instanceof BadRequestException) {
			throw error
		}

		// Обработка ошибок валидации параметров
		if (
			error.message?.includes('Invalid from/to') ||
			error.message?.includes('from must be <= to') ||
			error.message?.includes('Range too large')
		) {
			throw new BadRequestException(error.message)
		}

		// Ошибки преобразования дат
		if (error.message?.includes('Invalid Date')) {
			throw new BadRequestException(
				'Invalid date format. Please use ISO-8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)'
			)
		}

		// Ошибки базы данных
		if (error.code === 'P2002' || error.code === 'P2003') {
			throw new BadRequestException('Database constraint violation')
		}

		// Для всех остальных ошибок возвращаем общее сообщение
		throw new InternalServerErrorException(defaultMessage)
	}

	/**
	 * Обрабатывает ошибку при получении сводной аналитики
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleSummaryError(error: any, context: Record<string, any>): never {
		return this.handleError(
			error,
			context,
			'Error retrieving analytics summary'
		)
	}

	/**
	 * Обрабатывает ошибку при получении воронки
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleFunnelError(error: any, context: Record<string, any>): never {
		return this.handleError(error, context, 'Error retrieving funnel data')
	}

	/**
	 * Обрабатывает ошибку при получении временных рядов
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleTimeseriesError(
		error: any,
		context: Record<string, any>
	): never {
		return this.handleError(
			error,
			context,
			'Error retrieving timeseries data'
		)
	}

	/**
	 * Обрабатывает ошибку при получении топа ошибок
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleErrorsTopError(
		error: any,
		context: Record<string, any>
	): never {
		return this.handleError(
			error,
			context,
			'Error retrieving errors top data'
		)
	}

	/**
	 * Обрабатывает ошибку при получении данных о производительности отправки
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleSendingPerformanceError(
		error: any,
		context: Record<string, any>
	): never {
		return this.handleError(
			error,
			context,
			'Error retrieving sending performance data'
		)
	}

	/**
	 * Обрабатывает ошибку при получении распределения вовлеченности
	 * @param error - перехваченная ошибка
	 * @param context - контекст, в котором произошла ошибка
	 */
	public handleEngagementDistributionError(
		error: any,
		context: Record<string, any>
	): never {
		return this.handleError(
			error,
			context,
			'Error retrieving engagement distribution data'
		)
	}
}
