import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkUpdateGroupsDto, ContactsBulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkAddToGroupsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkUpdateGroupsDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contactIds, groupIds } = data

		// 1. Проверяем существование всех запрошенных групп у пользователя
		const groups = await this.prisma.contactGroup.findMany({
			where: {
				id: { in: groupIds },
				userId: userId
			},
			select: { id: true }
		})

		const foundGroupIds = groups.map(g => g.id)
		if (foundGroupIds.length !== groupIds.length) {
			const notFoundGroupIds = groupIds.filter(
				id => !foundGroupIds.includes(id)
			)
			throw new NotFoundException(
				`Группы с ID: ${notFoundGroupIds.join(', ')} не найдены.`
			)
		}

		// 2. Находим все контакты пользователя из списка contactIds
		const contacts = await this.prisma.contact.findMany({
			where: {
				id: { in: contactIds },
				userId: userId,
				isDeleted: false
			},
			select: { id: true }
		})

		const foundContactIds = contacts.map(c => c.id)
		const notFoundCount = contactIds.length - foundContactIds.length

		if (foundContactIds.length === 0) {
			return {
				success: false,
				processed: 0,
				failed: contactIds.length,
				errors: ['Ни один из указанных контактов не найден.']
			}
		}

		// 3. Формируем данные для создания связей
		const groupMembersToCreate = []
		for (const contactId of foundContactIds) {
			for (const groupId of foundGroupIds) {
				groupMembersToCreate.push({
					contactId,
					groupId
				})
			}
		}

		// 4. Добавляем контакты в группы и обновляем дату их изменения в транзакции
		await this.prisma.$transaction(async tx => {
			await tx.contactGroupMember.createMany({
				data: groupMembersToCreate,
				skipDuplicates: true
			})

			await tx.contact.updateMany({
				where: {
					id: { in: foundContactIds }
				},
				data: {
					updatedAt: new Date()
				}
			})
		})

		// 5. Возвращаем статистику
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
