import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, NotFoundException } from '@nestjs/common'
import { Queue } from 'bullmq'

import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class PermanentDeleteFileUsecase {
	constructor(
		private readonly prisma: PrismaService,
		@InjectQueue('storage-jobs') private readonly storageQueue: Queue
	) {}

	async execute(userId: string, fileId: string): Promise<void> {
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
				'Файл не найден в корзине или у вас нет прав на его удаление.'
			)
		}

		// Удаляем файл из базы данных
		await this.prisma.storageFile.delete({
			where: { id: fileId }
		})

		// Добавляем задачу на физическое удаление файла из S3
		await this.storageQueue.add(
			'delete-file',
			{
				storageKey: file.storageKey,
				thumbnailKey: file.thumbnailKey
			},
			{
				removeOnComplete: true,
				removeOnFail: true
			}
		)
	}
}
