import {
	Injectable,
	InternalServerErrorException,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class DeleteFolderUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, folderId: string): Promise<void> {
		const folder = await this.prisma.storageFolder.findUnique({
			where: { id: folderId, userId }
		})

		if (!folder) {
			throw new NotFoundException('Папка не найдена.')
		}

		// Рекурсивно находим все ID дочерних папок
		const allSubfolderIds = await this.findAllSubfolderIds(
			folder.id,
			userId
		)
		const allFolderIdsToDelete = [folder.id, ...allSubfolderIds]

		try {
			await this.prisma.$transaction(async tx => {
				// 1. Мягкое удаление всех файлов в удаляемых папках
				await tx.storageFile.updateMany({
					where: {
						folderId: { in: allFolderIdsToDelete },
						userId
					},
					data: {
						status: FileStatus.TRASHED,
						deletedAt: new Date()
					}
				})

				// 2. Жесткое удаление всех папок (исходной и всех дочерних)
				await tx.storageFolder.deleteMany({
					where: {
						id: { in: allFolderIdsToDelete },
						userId
					}
				})
			})
		} catch (error) {
			console.error('Ошибка при удалении папки:', error)
			throw new InternalServerErrorException(
				'Не удалось удалить папку из-за внутренней ошибки.'
			)
		}
	}

	private async findAllSubfolderIds(
		folderId: string,
		userId: string
	): Promise<string[]> {
		const directSubfolders = await this.prisma.storageFolder.findMany({
			where: { parentId: folderId, userId },
			select: { id: true }
		})

		const allSubfolderIds: string[] = directSubfolders.map(f => f.id)

		for (const subfolder of directSubfolders) {
			const nestedSubfolderIds = await this.findAllSubfolderIds(
				subfolder.id,
				userId
			)
			allSubfolderIds.push(...nestedSubfolderIds)
		}

		return allSubfolderIds
	}
}
