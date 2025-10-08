import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'

@Injectable()
export class DeleteBlockUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService
	) {}

	async execute(id: string, userId: string): Promise<{ success: boolean }> {
		// 1. Находим блок и проверяем права
		const blockToDelete = await this.prisma.reusableBlock.findFirst({
			where: {
				id,
				userId,
				isSystem: false
			},
			include: {
				preview: true
			}
		})

		if (!blockToDelete) {
			throw new NotFoundException(
				'Блок для удаления не найден или у вас нет прав на его удаление'
			)
		}

		// 2. Удаляем превью из S3 (если есть)
		if (blockToDelete.preview) {
			try {
				await this.storageService.deleteFile(
					blockToDelete.preview.storageKey
				)
			} catch (error) {
				console.error('Ошибка удаления превью блока из S3:', error)
				// Продолжаем удаление блока, даже если превью не удалилось
			}
		}

		// 3. Удаляем блок и связанный файл превью в транзакции
		const previewIdToDelete = blockToDelete.previewId
		await this.prisma.$transaction(async prisma => {
			await prisma.reusableBlock.delete({
				where: {
					id: blockToDelete.id
				}
			})

			if (previewIdToDelete) {
				await prisma.storageFile.delete({
					where: { id: previewIdToDelete }
				})
			}
		})

		return { success: true }
	}
}
