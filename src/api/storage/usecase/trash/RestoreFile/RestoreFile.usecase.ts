import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { RestoreFileDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class RestoreFileUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, fileId: string, payload: RestoreFileDto) {
		// Проверяем существование файла в корзине
		const file = await this.prisma.storageFile.findFirst({
			where: {
				id: fileId,
				userId,
				status: FileStatus.TRASHED
			}
		})

		if (!file) {
			throw new NotFoundException(
				'Файл не найден в корзине или у вас нет прав на его восстановление.'
			)
		}

		// Если указана папка для восстановления, проверяем её существование
		if (payload.folderId) {
			const folderExists = await this.prisma.storageFolder.findFirst({
				where: { id: payload.folderId, userId }
			})

			if (!folderExists) {
				throw new NotFoundException('Целевая папка не найдена.')
			}
		}

		// Проверяем, нет ли конфликта имен в целевой папке
		const nameConflict = await this.prisma.storageFile.findFirst({
			where: {
				name: file.name,
				userId,
				folderId: payload.folderId ?? null,
				status: FileStatus.AVAILABLE
			}
		})

		if (nameConflict) {
			throw new ConflictException(
				'Файл с таким именем уже существует в целевой папке.'
			)
		}

		// Восстанавливаем файл
		return this.prisma.storageFile.update({
			where: { id: fileId },
			data: {
				status: FileStatus.AVAILABLE,
				folderId: payload.folderId ?? file.folderId,
				deletedAt: null
			}
		})
	}
}
