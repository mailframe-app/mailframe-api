import { Injectable, Logger } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

export interface CleanupDeletedFieldsOptions {
	daysOld?: number
	userId?: string
	batchSize?: number
}

export interface CleanupDeletedFieldsResponseDto {
	success: boolean
	message: string
	processedFields: number
	deletedDataCount: number
	cleanedFields: Array<{
		id: string
		name: string
		key: string
		userId: string
		deletedAt: Date
		dataCount: number
	}>
}

@Injectable()
export class CleanupDeletedFieldsUsecase {
	private readonly logger = new Logger(CleanupDeletedFieldsUsecase.name)

	constructor(private readonly prisma: PrismaService) {}

	async execute(
		options: CleanupDeletedFieldsOptions = {}
	): Promise<CleanupDeletedFieldsResponseDto> {
		const { daysOld = 30, userId, batchSize = 100 } = options

		// Вычисляем дату отсечки
		const cutoffDate = new Date()
		cutoffDate.setDate(cutoffDate.getDate() - daysOld)

		this.logger.log(
			`Начинаю очистку удаленных полей старше ${daysOld} дней (до ${cutoffDate.toISOString()})`
		)

		// Находим поля для удаления
		const fieldsToDelete =
			await this.prisma.userContactFieldDefinition.findMany({
				where: {
					isDeleted: true,
					isSystem: false, // Никогда не удаляем системные поля
					deletedAt: {
						lte: cutoffDate
					},
					...(userId && { userId })
				},
				take: batchSize,
				orderBy: {
					deletedAt: 'asc' // Сначала самые старые
				}
			})

		if (fieldsToDelete.length === 0) {
			return {
				success: true,
				message: 'Нет полей для очистки',
				processedFields: 0,
				deletedDataCount: 0,
				cleanedFields: []
			}
		}

		this.logger.log(
			`Найдено ${fieldsToDelete.length} полей для физического удаления`
		)

		const cleanedFields: CleanupDeletedFieldsResponseDto['cleanedFields'] =
			[]
		let totalDeletedDataCount = 0

		// Обрабатываем каждое поле в отдельной транзакции для надежности
		for (const field of fieldsToDelete) {
			try {
				const result = await this.prisma.$transaction(async tx => {
					// Подсчитываем данные
					const dataCount = await tx.contactField.count({
						where: {
							fieldDefinitionId: field.id
						}
					})

					// Удаляем данные поля
					await tx.contactField.deleteMany({
						where: {
							fieldDefinitionId: field.id
						}
					})

					// Удаляем определение поля
					await tx.userContactFieldDefinition.delete({
						where: {
							id: field.id
						}
					})

					return { dataCount }
				})

				cleanedFields.push({
					id: field.id,
					name: field.name,
					key: field.key,
					userId: field.userId,
					deletedAt: field.deletedAt,
					dataCount: result.dataCount
				})

				totalDeletedDataCount += result.dataCount

				this.logger.log(
					`Удалено поле '${field.name}' (${field.key}) с ${result.dataCount} записями данных`
				)
			} catch (error) {
				this.logger.error(
					`Ошибка при удалении поля '${field.name}' (${field.id}):`,
					error
				)
				// Продолжаем обработку других полей
			}
		}

		const message = userId
			? `Очищено ${cleanedFields.length} полей пользователя ${userId}`
			: `Очищено ${cleanedFields.length} полей из ${fieldsToDelete.length} найденных`

		this.logger.log(
			`${message}. Всего удалено ${totalDeletedDataCount} записей данных`
		)

		return {
			success: true,
			message,
			processedFields: cleanedFields.length,
			deletedDataCount: totalDeletedDataCount,
			cleanedFields
		}
	}
}
