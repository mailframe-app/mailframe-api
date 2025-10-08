import { Injectable, Logger } from '@nestjs/common'
import { Cron } from '@nestjs/schedule'

import { CleanupDeletedFieldsUsecase } from './usecase/CleanupDeletedFields/CleanupDeletedFields.usecase'

@Injectable()
export class FieldsMaintenanceService {
	private readonly logger = new Logger(FieldsMaintenanceService.name)

	constructor(
		private readonly cleanupDeletedFieldsUsecase: CleanupDeletedFieldsUsecase
	) {}

	/**
	 * Ежедневная очистка полей старше 30 дней
	 * Выполняется каждый день в 02:00
	 */
	@Cron('0 2 * * *', {
		name: 'daily-fields-cleanup',
		timeZone: 'UTC'
	})
	async dailyFieldsCleanup() {
		this.logger.log('🧹 Начинаю ежедневную очистку удаленных полей...')

		try {
			const result = await this.cleanupDeletedFieldsUsecase.execute({
				daysOld: 30, // Поля старше 30 дней
				batchSize: 100
				// userId не указан = очищаем у всех пользователей
			})

			if (result.processedFields > 0) {
				this.logger.log(
					`✅ Ежедневная очистка завершена: ${result.processedFields} полей, ${result.deletedDataCount} записей данных`
				)
			} else {
				this.logger.log('✅ Ежедневная очистка: нет полей для удаления')
			}
		} catch (error) {
			this.logger.error('❌ Ошибка при ежедневной очистке полей:', error)
		}
	}

	/**
	 * Еженедельная агрессивная очистка полей старше 7 дней
	 * Выполняется каждое воскресенье в 03:00
	 */
	@Cron('0 3 * * 0', {
		name: 'weekly-aggressive-cleanup',
		timeZone: 'UTC'
	})
	async weeklyAggressiveCleanup() {
		this.logger.log(
			'🧹 Начинаю еженедельную агрессивную очистку удаленных полей...'
		)

		try {
			const result = await this.cleanupDeletedFieldsUsecase.execute({
				daysOld: 7, // Более агрессивная очистка - поля старше 7 дней
				batchSize: 200
			})

			if (result.processedFields > 0) {
				this.logger.log(
					`✅ Еженедельная очистка завершена: ${result.processedFields} полей, ${result.deletedDataCount} записей данных`
				)
			} else {
				this.logger.log(
					'✅ Еженедельная очистка: нет полей для удаления'
				)
			}
		} catch (error) {
			this.logger.error(
				'❌ Ошибка при еженедельной очистке полей:',
				error
			)
		}
	}

	/**
	 * Ручной запуск очистки (для отладки или экстренных случаев)
	 */
	async manualCleanup(daysOld = 30, batchSize = 100) {
		this.logger.log(
			`🧹 Ручной запуск очистки полей старше ${daysOld} дней...`
		)

		try {
			const result = await this.cleanupDeletedFieldsUsecase.execute({
				daysOld,
				batchSize
			})

			this.logger.log(
				`✅ Ручная очистка завершена: ${result.processedFields} полей, ${result.deletedDataCount} записей данных`
			)

			return result
		} catch (error) {
			this.logger.error('❌ Ошибка при ручной очистке полей:', error)
			throw error
		}
	}
}
