import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkRestoreDto, ContactsBulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkRestoreUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkRestoreDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contactIds } = data

		// 1. Найти все контакты в корзине, принадлежащие пользователю
		const contactsToRestore = await this.prisma.contact.findMany({
			where: {
				id: { in: contactIds },
				userId,
				isDeleted: true
			}
		})

		if (contactsToRestore.length === 0) {
			return {
				success: true,
				processed: 0,
				failed: contactIds.length,
				errors: ['Ни один из указанных контактов не найден в корзине.']
			}
		}

		const emailsToRestore = contactsToRestore.map(c => c.email)

		// 2. Найти все активные контакты, email которых совпадает с восстанавливаемыми
		const conflictingContacts = await this.prisma.contact.findMany({
			where: {
				userId,
				isDeleted: false,
				email: { in: emailsToRestore }
			},
			select: { email: true }
		})

		const conflictingEmails = new Set(conflictingContacts.map(c => c.email))

		// 3. Разделить контакты на те, которые можно восстановить, и те, которые конфликтуют
		const contactsToProcess: { id: string }[] = []
		const errors: string[] = []

		for (const contact of contactsToRestore) {
			if (conflictingEmails.has(contact.email)) {
				errors.push(
					`Контакт с email '${contact.email}' не может быть восстановлен, так как активный контакт с таким email уже существует.`
				)
			} else {
				contactsToProcess.push({ id: contact.id })
			}
		}

		// 4. Восстановить контакты, для которых нет конфликтов
		let processedCount = 0
		if (contactsToProcess.length > 0) {
			const result = await this.prisma.contact.updateMany({
				where: {
					id: { in: contactsToProcess.map(c => c.id) }
				},
				data: {
					isDeleted: false,
					deletedAt: null
				}
			})
			processedCount = result.count
		}

		const totalFailed =
			contactIds.length - contactsToRestore.length + errors.length

		return {
			success: totalFailed === 0,
			processed: processedCount,
			failed: totalFailed,
			errors
		}
	}
}
