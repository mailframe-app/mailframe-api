import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { DeleteContactResponseDto } from '../../dtos'

@Injectable()
export class DeleteContactUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		contactId: string
	): Promise<DeleteContactResponseDto> {
		const existingContact = await this.prisma.contact.findFirst({
			where: {
				id: contactId,
				userId,
				isDeleted: false // Ищем только среди активных
			}
		})

		if (!existingContact) {
			throw new NotFoundException('Контакт не найден')
		}

		await this.prisma.contact.update({
			where: {
				id: contactId
			},
			data: {
				isDeleted: true,
				deletedAt: new Date()
			}
		})

		return {
			success: true,
			message: 'Контакт успешно удален'
		}
	}
}
