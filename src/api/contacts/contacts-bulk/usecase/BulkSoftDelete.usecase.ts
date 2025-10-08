import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkDeleteDto, ContactsBulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkSoftDeleteUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkDeleteDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contactIds } = data

		const result = await this.prisma.contact.updateMany({
			where: {
				id: { in: contactIds },
				userId: userId,
				isDeleted: false // Обновляем только те, что еще не в корзине
			},
			data: {
				isDeleted: true,
				deletedAt: new Date()
			}
		})

		const processedCount = result.count
		const failedCount = contactIds.length - processedCount

		return {
			success: true,
			processed: processedCount,
			failed: failedCount,
			errors:
				failedCount > 0
					? [
							`Не удалось найти или обновить ${failedCount} контактов. Возможно, они уже были удалены или не принадлежат вам.`
						]
					: []
		}
	}
}
