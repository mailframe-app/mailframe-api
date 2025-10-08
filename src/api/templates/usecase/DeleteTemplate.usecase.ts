import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'

@Injectable()
export class DeleteTemplateUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService
	) {}

	async execute(id: string, userId: string): Promise<{ success: boolean }> {
		// 1. Находим шаблон и проверяем права
		const templateToDelete = await this.prisma.emailTemplate.findUnique({
			where: { id },
			include: { preview: true }
		})

		if (!templateToDelete) {
			throw new NotFoundException('Шаблон не найден')
		}

		if (templateToDelete.userId !== userId || templateToDelete.isSystem) {
			throw new ForbiddenException('Вы не можете удалить этот шаблон')
		}

		// 2. Удаляем превью из S3 (если есть)
		if (templateToDelete.preview) {
			try {
				await this.storageService.deleteFile(
					templateToDelete.preview.storageKey
				)
			} catch (error) {
				console.error('Ошибка удаления превью из S3:', error)
				// Продолжаем удаление шаблона даже если превью не удалилось
			}
		}

		// 3. Удаляем шаблон и связанную с ним запись о файле превью в транзакции
		const previewIdToDelete = templateToDelete.previewId

		await this.prisma.$transaction(async prisma => {
			await prisma.emailTemplate.delete({
				where: { id }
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
