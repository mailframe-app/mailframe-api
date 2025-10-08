import { Injectable, NotFoundException } from '@nestjs/common'

import { ToggleFavoriteDto } from '@/api/storage/dtos/request/toggle-favorite.dto'
import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageFile } from '@/generated/client'

@Injectable()
export class ToggleFavoriteUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(
		userId: string,
		fileId: string,
		payload: ToggleFavoriteDto
	): Promise<StorageFile> {
		const file = await this.prismaService.storageFile.findFirst({
			where: { id: fileId, userId }
		})

		if (!file) {
			throw new NotFoundException(
				'Файл не найден или у вас нет прав на его изменение.'
			)
		}

		return this.prismaService.storageFile.update({
			where: { id: fileId },
			data: {
				isFavorite: payload.isFavorite
			}
		})
	}
}
