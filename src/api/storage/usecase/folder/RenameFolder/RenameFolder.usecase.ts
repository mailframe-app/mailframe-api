import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { UpdateFolderDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class RenameFolderUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, folderId: string, payload: UpdateFolderDto) {
		const folderToRename = await this.prisma.storageFolder.findUnique({
			where: { id: folderId, userId }
		})

		if (!folderToRename) {
			throw new NotFoundException('Папка не найдена.')
		}

		const existingFolderWithSameName =
			await this.prisma.storageFolder.findFirst({
				where: {
					name: payload.name,
					parentId: folderToRename.parentId,
					userId,
					id: { not: folderId } // Исключаем саму себя из проверки
				}
			})

		if (existingFolderWithSameName) {
			throw new ConflictException(
				'Папка с таким именем уже существует в этом расположении.'
			)
		}

		return this.prisma.storageFolder.update({
			where: { id: folderId },
			data: { name: payload.name }
		})
	}
}
