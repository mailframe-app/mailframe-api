import { Injectable } from '@nestjs/common'

import { GetStorageItemsDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus } from '@/generated/client'

@Injectable()
export class GetTrashedFilesUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, params: GetStorageItemsDto) {
		// Базовые условия для файлов в корзине
		const fileWhereConditions = {
			userId,
			status: FileStatus.TRASHED,
			emailTemplatePreview: null,
			reusableBlockPreview: null
		}

		// Добавляем условия поиска по имени
		if (params.search) {
			fileWhereConditions['name'] = {
				contains: params.search,
				mode: 'insensitive'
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
				orderBy['createdAt'] = params.sortOrder || 'desc'
				break
			default:
				// По умолчанию сортируем по дате удаления (сначала новые)
				orderBy['deletedAt'] = 'desc'
				break
		}

		// Настройка пагинации
		const page = params.page || 1
		const limit = params.limit || 20
		const skip = (page - 1) * limit

		// Получаем общее количество файлов в корзине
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
