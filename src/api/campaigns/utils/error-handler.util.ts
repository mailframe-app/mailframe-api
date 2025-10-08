import {
	HttpException,
	Injectable,
	InternalServerErrorException
} from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

/**
 * Централизованный обработчик ошибок для модуля кампаний
 */
@Injectable()
export class CampaignErrorHandler {
	constructor(private readonly logger: PinoLogger) {}

	/**
	 * Обрабатывает ошибки операций с кампаниями
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 * @param defaultMessage Сообщение по умолчанию для InternalServerErrorException
	 * @returns никогда не возвращает значение, всегда выбрасывает исключение
	 * @throws HttpException или InternalServerErrorException
	 */
	handleError(
		error: any,
		context: Record<string, any>,
		defaultMessage: string
	): never {
		this.logger.error(
			{ error, ...context },
			error.message || defaultMessage
		)

		if (error instanceof HttpException) {
			throw error
		}

		throw new InternalServerErrorException(defaultMessage)
	}

	/**
	 * Обрабатывает ошибки при получении данных кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleGetError(error: any, context: Record<string, any>): never {
		return this.handleError(
			error,
			context,
			'Не удалось получить данные кампании'
		)
	}

	/**
	 * Обрабатывает ошибки при создании кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleCreateError(error: any, context: Record<string, any>): never {
		return this.handleError(error, context, 'Не удалось создать кампанию')
	}

	/**
	 * Обрабатывает ошибки при обновлении кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleUpdateError(error: any, context: Record<string, any>): never {
		return this.handleError(error, context, 'Не удалось обновить кампанию')
	}

	/**
	 * Обрабатывает ошибки при удалении кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleDeleteError(error: any, context: Record<string, any>): never {
		return this.handleError(error, context, 'Не удалось удалить кампанию')
	}

	/**
	 * Обрабатывает ошибки при запуске кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleStartError(error: any, context: Record<string, any>): never {
		return this.handleError(error, context, 'Не удалось запустить кампанию')
	}

	/**
	 * Обрабатывает ошибки при планировании кампании
	 * @param error Исходная ошибка
	 * @param context Контекст ошибки (метаданные)
	 */
	handleScheduleError(error: any, context: Record<string, any>): never {
		return this.handleError(
			error,
			context,
			'Не удалось запланировать кампанию'
		)
	}
}
