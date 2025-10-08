import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { MoveFolderDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class MoveFolderUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, folderId: string, payload: MoveFolderDto) {
		const { newParentId } = payload

		if (folderId === newParentId) {
			throw new BadRequestException(
				'Нельзя переместить папку в саму себя.'
			)
		}

		// 1. Получаем данные concurrently для производительности
		const [folderToMove, targetParentFolder] = await Promise.all([
			this.prisma.storageFolder.findUnique({
				where: { id: folderId, userId }
			}),
			newParentId
				? this.prisma.storageFolder.findUnique({
						where: { id: newParentId, userId }
					})
				: null
		])

		// 2. Проверяем, что папки существуют
		if (!folderToMove) {
			throw new NotFoundException('Перемещаемая папка не найдена.')
		}

		if (newParentId && !targetParentFolder) {
			throw new NotFoundException('Целевая папка не найдена.')
		}

		// 3. Предотвращаем перемещение в собственную дочернюю папку (проверка на цикл)
		if (newParentId) {
			const descendantIds = await this.findAllSubfolderIds(
				folderId,
				userId
			)
			if (descendantIds.includes(newParentId)) {
				throw new BadRequestException(
					'Нельзя переместить папку в собственную дочернюю папку.'
				)
			}
		}

		// 4. Проверяем конфликт имен в целевой папке
		const existingFolderWithSameName =
			await this.prisma.storageFolder.findFirst({
				where: {
					name: folderToMove.name,
					parentId: newParentId,
					userId: userId
				}
			})

		if (existingFolderWithSameName) {
			throw new ConflictException(
				'Папка с таким именем уже существует в целевом расположении.'
			)
		}

		// 5. Выполняем перемещение
		return this.prisma.storageFolder.update({
			where: { id: folderId },
			data: { parentId: newParentId }
		})
	}

	/**
	 * Рекурсивно находит ID всех дочерних папок.
	 */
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
