import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkUpdateFieldDto, ContactsBulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkUpdateFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkUpdateFieldDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contactIds, fieldKey, value } = data

		// 1. Проверяем, существует ли такое поле у пользователя и не является ли оно системным
		const fieldDefinition =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					userId,
					key: fieldKey,
					isDeleted: false
				}
			})

		if (!fieldDefinition) {
			throw new NotFoundException(
				`Поле с ключом '${fieldKey}' не найдено.`
			)
		}
		if (fieldDefinition.isSystem) {
			throw new NotFoundException(
				`Системные поля не могут быть обновлены массово.`
			)
		}

		// 2. Находим все контакты пользователя из списка contactIds
		const contactsToUpdate = await this.prisma.contact.findMany({
			where: {
				id: { in: contactIds },
				userId: userId,
				isDeleted: false
			},
			select: { id: true }
		})

		const foundContactIds = contactsToUpdate.map(c => c.id)
		const notFoundCount = contactIds.length - foundContactIds.length

		if (foundContactIds.length === 0) {
			return {
				success: false,
				processed: 0,
				failed: contactIds.length,
				errors: ['Ни один из указанных контактов не найден.']
			}
		}

		// 3. Обновляем или создаем (upsert) значения полей для всех найденных контактов
		// Это делается в транзакции для обеспечения целостности данных
		await this.prisma.$transaction(async tx => {
			// Выполняем все upsert-операции параллельно для максимальной производительности
			await Promise.all(
				foundContactIds.map(contactId =>
					tx.contactField.upsert({
						where: {
							contactId_fieldDefinitionId: {
								contactId: contactId,
								fieldDefinitionId: fieldDefinition.id
							}
						},
						update: {
							value: value
						},
						create: {
							contactId: contactId,
							fieldDefinitionId: fieldDefinition.id,
							value: value
						}
					})
				)
			)

			// Также обновим updatedAt у самих контактов
			await tx.contact.updateMany({
				where: {
					id: { in: foundContactIds }
				},
				data: {
					updatedAt: new Date()
				}
			})
		})

		// 4. Возвращаем статистику операции
		return {
			success: true,
			processed: foundContactIds.length,
			failed: notFoundCount,
			errors:
				notFoundCount > 0
					? [
							`Не удалось найти ${notFoundCount} контактов из запрошенного списка.`
						]
					: []
		}
	}
}
