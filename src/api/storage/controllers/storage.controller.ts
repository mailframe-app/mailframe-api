import {
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Query
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
	ApiOkResponse,
	ApiOperation,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { Authorization, Authorized } from '@/core/decorators'
import { PrismaService } from '@/core/prisma/prisma.service'
import { FileStatus, Prisma, User } from '@/generated/client'

import { GetStorageItemsDto, StorageItemResponseDto } from '../dtos'
import { BreadcrumbDto } from '../dtos/response/storage-item-response.dto'
import { mapToFileResponse, mapToFolderResponse } from '../utils'

@ApiTags('Файловый менеджер')
@Controller('storage')
export class StorageController {
	private readonly s3Config: {
		region: string
		endpoint?: string
		publicEndpoint?: string
		bucketName: string
	}

	constructor(
		private readonly prisma: PrismaService,
		private readonly configService: ConfigService
	) {
		this.s3Config = {
			region: this.configService.get<string>('AWS_REGION'),
			endpoint: this.configService.get<string>('AWS_ENDPOINT'),
			publicEndpoint: this.configService.get<string>(
				'AWS_PUBLIC_ENDPOINT'
			),
			bucketName: this.configService.get<string>('AWS_BUCKET_NAME')
		}
	}

	@Get('items')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Получить содержимое папки (файлы и папки)',
		description: `
**Назначение:** Возвращает объединенный список папок и файлов для указанной директории.

**Фильтры:**
- По папке (parentId) - null для корня
- По названию (search)
- Только избранные файлы (onlyFavorites)
- По типу файла (mimeType)

**Результат:**
- Список папок и файлов с пагинацией
- Навигационные хлебные крошки
- Метаинформация о текущей папке
`
	})
	@ApiOkResponse({
		description: 'Содержимое папки успешно получено.',
		type: StorageItemResponseDto
	})
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getStorageItems(
		@Authorized() user: User,
		@Query() params: GetStorageItemsDto
	): Promise<StorageItemResponseDto> {
		const {
			parentId,
			search,
			sortBy = 'createdAt',
			sortOrder = 'desc',
			page = 1,
			limit = 20
		} = params

		// Подготовка правил сортировки отдельно для папок и файлов
		const folderOrderBy: Prisma.StorageFolderOrderByWithRelationInput =
			sortBy === 'size' ? { name: 'asc' } : { [sortBy]: sortOrder }
		const fileOrderBy: Prisma.StorageFileOrderByWithRelationInput =
			sortBy === 'size' ? { size: sortOrder } : { [sortBy]: sortOrder }

		if (parentId) {
			const folderExists = await this.prisma.storageFolder.findFirst({
				where: { id: parentId, userId: user.id }
			})
			if (!folderExists) {
				throw new NotFoundException('Папка не найдена.')
			}
		}

		const skip = (page - 1) * limit
		const where: Prisma.StorageFolderWhereInput = {
			userId: user.id,
			parentId: parentId ?? null,
			...(search && {
				name: { contains: search, mode: 'insensitive' }
			})
		}

		const whereFiles: Prisma.StorageFileWhereInput = {
			userId: user.id,
			folderId: parentId ?? null,
			status: FileStatus.AVAILABLE,

			NOT: {
				name: {
					contains: '-preview.png'
				}
			},
			...(params.onlyFavorites && { isFavorite: true }),
			...(params.mimeType && {
				mimeType: { startsWith: params.mimeType }
			}),
			...(search && {
				name: { contains: search, mode: 'insensitive' }
			})
		}

		const [folders, files, totalFolders, totalFiles] =
			await this.prisma.$transaction([
				this.prisma.storageFolder.findMany({
					where,
					orderBy: folderOrderBy,
					skip,
					take: limit
				}),
				this.prisma.storageFile.findMany({
					where: whereFiles,
					orderBy: fileOrderBy,
					skip,
					take: limit
				}),
				this.prisma.storageFolder.count({ where }),
				this.prisma.storageFile.count({ where: whereFiles })
			])

		// Вычисляем количество файлов для каждой папки с учетом фильтрации
		const folderFilesCounts = await Promise.all(
			folders.map(async folder => {
				const count = await this.prisma.storageFile.count({
					where: {
						userId: user.id,
						folderId: folder.id,
						status: FileStatus.AVAILABLE,
						// Исключаем файлы превью шаблонов и блоков по имени
						NOT: {
							name: {
								contains: '-preview.png'
							}
						}
					}
				})
				return { folderId: folder.id, count }
			})
		)

		const totalItems = totalFolders + totalFiles
		const totalPages = Math.ceil(totalItems / limit)

		const breadcrumbs: BreadcrumbDto[] = []
		let currentParentId = parentId
		while (currentParentId) {
			const parent = await this.prisma.storageFolder.findUnique({
				where: { id: currentParentId },
				select: { id: true, name: true, parentId: true }
			})
			if (!parent) break
			breadcrumbs.unshift({ id: parent.id, name: parent.name })
			currentParentId = parent.parentId
		}
		breadcrumbs.unshift({ id: null, name: 'Root' })

		return {
			folders: folders.map(folder => {
				const filesCount =
					folderFilesCounts.find(fc => fc.folderId === folder.id)
						?.count || 0
				return mapToFolderResponse(folder, filesCount)
			}),
			files: files.map(file => mapToFileResponse(file, this.s3Config)),
			meta: {
				totalFiles: totalItems,
				path: breadcrumbs,
				parentId: parentId ?? null,
				page: page,
				limit: limit,
				totalPages: totalPages
			}
		}
	}
}
