import { InjectQueue } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { Queue } from 'bullmq'

import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class EmptyTrashUsecase {
	constructor(
		private readonly prisma: PrismaService,
		@InjectQueue('storage-jobs') private readonly storageQueue: Queue
	) {}

	async execute(userId: string): Promise<void> {
		// Получаем все файлы пользователя в корзине
		const trashedFiles = await this.prisma.storageFile.findMany({
			where: {
				userId,
				status: FileStatus.TRASHED
			},
			select: {
				id: true,
				storageKey: true,
				thumbnailKey: true
			}
		})

		if (trashedFiles.length === 0) {
			return
		}

		// Удаляем все файлы из базы данных
		await this.prisma.storageFile.deleteMany({
			where: {
				userId,
				status: FileStatus.TRASHED
			}
		})

		// Добавляем задачи на физическое удаление файлов из S3
		for (const file of trashedFiles) {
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
}
