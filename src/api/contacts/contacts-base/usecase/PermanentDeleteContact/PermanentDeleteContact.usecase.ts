import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { PermanentDeleteResponseDto } from '../../dtos'

@Injectable()
export class PermanentDeleteContactUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		contactId: string
	): Promise<PermanentDeleteResponseDto> {
		const contactToDelete = await this.prisma.contact.findFirst({
			where: {
				id: contactId,
				userId,
				isDeleted: true // Убеждаемся, что удаляем контакт из корзины
			}
		})

		if (!contactToDelete) {
			throw new NotFoundException('Контакт в корзине не найден')
		}

		// Физически удаляем контакт и все его связанные данные каскадно
		await this.prisma.contact.delete({
			where: {
				id: contactId
			}
		})

		return {
			success: true,
			message: 'Контакт окончательно удален'
		}
	}
}
