import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { UpdateFileDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageFile } from '@/generated/client'

@Injectable()
export class RenameFileUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fileId: string,
		payload: UpdateFileDto
	): Promise<StorageFile> {
		// Проверяем существование файла и права доступа
		const file = await this.prisma.storageFile.findFirst({
			where: {
				id: fileId,
				userId
			}
		})

		if (!file) {
			throw new NotFoundException(
				'Файл не найден или у вас нет прав на его изменение.'
			)
		}

		const nameConflict = await this.prisma.storageFile.findFirst({
			where: {
				name: payload.name,
				userId,
				folderId: file.folderId,
				id: { not: fileId }
			}
		})

		if (nameConflict) {
			throw new ConflictException(
				'Файл с таким именем уже существует в этой папке.'
			)
		}

		return this.prisma.storageFile.update({
			where: { id: fileId },
			data: { name: payload.name }
		})
	}
}
