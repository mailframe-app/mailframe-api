import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class ToggleFavoriteUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		templateId: string,
		userId: string
	): Promise<{ isFavorite: boolean }> {
		// 1. Проверяем существование шаблона и права доступа
		const template = await this.prisma.emailTemplate.findUnique({
			where: { id: templateId }
		})

		if (!template) {
			throw new NotFoundException('Шаблон не найден')
		}

		// 2. Проверяем права доступа (владелец или системный шаблон)
		if (!template.isSystem && template.userId !== userId) {
			throw new ForbiddenException('У вас нет доступа к этому шаблону')
		}

		// 3. Проверяем текущий статус избранного
		const existingFavorite = await this.prisma.favorite.findUnique({
			where: {
				userId_templateId: {
					userId,
					templateId
				}
			}
		})

		let isFavorite: boolean

		if (existingFavorite) {
			// Удаляем из избранного
			await this.prisma.favorite.delete({
				where: {
					userId_templateId: {
						userId,
						templateId
					}
				}
			})
			isFavorite = false
		} else {
			// Добавляем в избранное
			await this.prisma.favorite.create({
				data: {
					userId,
					templateId
				}
			})
			isFavorite = true
		}

		return { isFavorite }
	}
}
