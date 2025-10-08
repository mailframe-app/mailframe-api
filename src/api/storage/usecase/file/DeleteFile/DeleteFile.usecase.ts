import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class DeleteFileUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, fileId: string): Promise<void> {
		const file = await this.prisma.storageFile.findFirst({
			where: {
				id: fileId,
				userId
			}
		})

		if (!file) {
			throw new NotFoundException(
				'Файл не найден или у вас нет прав на его удаление.'
			)
		}

		await this.prisma.storageFile.update({
			where: { id: fileId },
			data: {
				status: FileStatus.TRASHED,
				deletedAt: new Date()
			}
		})
	}
}
