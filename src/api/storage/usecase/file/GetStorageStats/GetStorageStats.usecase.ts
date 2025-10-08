import { Injectable } from '@nestjs/common'

import { StorageStatsResponseDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class GetStorageStatsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string): Promise<StorageStatsResponseDto> {
		// Получаем общее количество папок
		const totalFolders = await this.prisma.storageFolder.count({
			where: { userId }
		})

		// Получаем общее количество файлов (не в корзине)
		const totalFiles = await this.prisma.storageFile.count({
			where: {
				userId,
				status: FileStatus.AVAILABLE,

				NOT: {
					name: {
						contains: '-preview.png'
					}
				}
			}
		})

		// Получаем общий размер файлов
		const sizeResult = await this.prisma.storageFile.aggregate({
			_sum: {
				size: true
			},
			where: {
				userId,
				status: FileStatus.AVAILABLE,
				NOT: {
					name: {
						contains: '-preview.png'
					}
				}
			}
		})

		const totalSize = Number(sizeResult._sum.size || 0)

		return {
			totalSize,
			totalFiles,
			totalFolders
		}
	}
}
