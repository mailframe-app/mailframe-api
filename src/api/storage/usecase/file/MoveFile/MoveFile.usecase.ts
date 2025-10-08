import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { MoveFileDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageFile } from '@/generated/client'

@Injectable()
export class MoveFileUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fileId: string,
		payload: MoveFileDto
	): Promise<StorageFile> {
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

		if (payload.folderId) {
			const targetFolder = await this.prisma.storageFolder.findFirst({
				where: {
					id: payload.folderId,
					userId
				}
			})

			if (!targetFolder) {
				throw new NotFoundException('Целевая папка не найдена.')
			}
		}

		const nameConflict = await this.prisma.storageFile.findFirst({
			where: {
				name: file.name,
				userId,
				folderId: payload.folderId ?? null,
				id: { not: fileId }
			}
		})

		if (nameConflict) {
			throw new ConflictException(
				'Файл с таким именем уже существует в целевой папке.'
			)
		}

		return this.prisma.storageFile.update({
			where: { id: fileId },
			data: { folderId: payload.folderId }
		})
	}
}
