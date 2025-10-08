import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { GetStorageItemsDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class GetFilesUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, params: GetStorageItemsDto) {
		if (params.parentId) {
			const folderExists = await this.prisma.storageFolder.findFirst({
				where: { id: params.parentId, userId }
			})

			if (!folderExists) {
				throw new NotFoundException('Папка не найдена.')
			}
		}

		// Базовые условия для файлов
		const fileWhereConditions = {
			userId,
			status: FileStatus.AVAILABLE,
			// folderId: params.parentId ?? null,

			NOT: {
				name: {
					contains: '-preview.png'
				}
			}
		}

		// Добавляем условия поиска по имени
		if (params.search) {
			fileWhereConditions['name'] = {
				contains: params.search,
				mode: 'insensitive'
			}
		}

		// Фильтр по избранным файлам
		if (params.onlyFavorites) {
			fileWhereConditions['isFavorite'] = true
		}

		// Фильтр по типу MIME
		if (params.mimeType) {
			fileWhereConditions['mimeType'] = {
				startsWith: params.mimeType
			}
		}

		// Определение сортировки
		const orderBy = {}
		switch (params.sortBy) {
			case 'name':
				orderBy['name'] = params.sortOrder || 'asc'
				break
			case 'size':
				orderBy['size'] = params.sortOrder || 'desc'
				break
			case 'createdAt':
			default:
				orderBy['createdAt'] = params.sortOrder || 'desc'
				break
		}

		// Настройка пагинации
		const page = params.page || 1
		const limit = params.limit || 20

		if (page < 1 || limit < 1) {
			throw new BadRequestException('Некорректные параметры пагинации.')
		}

		const skip = (page - 1) * limit

		// Получаем общее количество файлов
		const totalFiles = await this.prisma.storageFile.count({
			where: fileWhereConditions
		})

		// Получаем файлы с пагинацией и сортировкой
		const files = await this.prisma.storageFile.findMany({
			where: fileWhereConditions,
			orderBy,
			skip,
			take: limit
		})

		// Формируем ответ
		return {
			items: files,
			pagination: {
				total: totalFiles,
				page,
				limit,
				totalPages: Math.ceil(totalFiles / limit)
			}
		}
	}
}
