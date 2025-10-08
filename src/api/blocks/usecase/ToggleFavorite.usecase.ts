import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class ToggleFavoriteUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		blockId: string,
		userId: string
	): Promise<{ isFavorite: boolean }> {
		// 1. Проверяем существование блока и права доступа
		const block = await this.prisma.reusableBlock.findFirst({
			where: {
				id: blockId,
				OR: [{ userId }, { isSystem: true }]
			},
			select: { id: true }
		})

		if (!block) {
			throw new NotFoundException('Блок не найден')
		}

		// 2. Проверяем текущий статус избранного
		const existingFavorite = await this.prisma.favorite.findUnique({
			where: {
				userId_reusableBlockId: {
					userId,
					reusableBlockId: blockId
				}
			}
		})

		let isFavorite: boolean

		if (existingFavorite) {
			// Удаляем из избранного
			await this.prisma.favorite.delete({
				where: {
					userId_reusableBlockId: {
						userId,
						reusableBlockId: blockId
					}
				}
			})
			isFavorite = false
		} else {
			// Добавляем в избранное
			await this.prisma.favorite.create({
				data: {
					userId,
					reusableBlockId: blockId
				}
			})
			isFavorite = true
		}

		return { isFavorite }
	}
}
