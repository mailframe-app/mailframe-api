import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { RestoreContactResponseDto } from '../../dtos'

@Injectable()
export class RestoreContactUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		contactId: string
	): Promise<RestoreContactResponseDto> {
		const contactToRestore = await this.prisma.contact.findFirst({
			where: {
				id: contactId,
				userId,
				isDeleted: true
			}
		})

		if (!contactToRestore) {
			throw new NotFoundException('Удаленный контакт не найден')
		}

		// Проверяем, не существует ли уже активный контакт с таким email
		const existingActiveContact = await this.prisma.contact.findFirst({
			where: {
				userId,
				email: contactToRestore.email,
				isDeleted: false
			}
		})

		if (existingActiveContact) {
			throw new ConflictException(
				`Невозможно восстановить контакт. Активный контакт с email '${contactToRestore.email}' уже существует.`
			)
		}

		// Восстанавливаем контакт, не запрашивая его обратно
		await this.prisma.contact.update({
			where: { id: contactId },
			data: {
				isDeleted: false,
				deletedAt: null
			}
		})

		return {
			success: true,
			message: 'Контакт успешно восстановлен',
			restoredContactId: contactId
		}
	}
}
