import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { getPublicUrl } from '@/core/storage/utils'
import { Prisma, ReusableBlock, StorageFile } from '@/generated/client'

import {
	BlockListItemDto,
	GetBlocksFilterDto,
	GetBlocksResponseDto
} from '../dtos'

type BlockWithDetails = ReusableBlock & {
	preview: StorageFile | null
	tags: { id: string; name: string; slug: string }[]
}

@Injectable()
export class GetBlocksUseCase {
	constructor(
		private readonly prisma: PrismaService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		userId: string,
		filters: GetBlocksFilterDto
	): Promise<GetBlocksResponseDto> {
		const {
			tags,
			favoritesOnly,
			search,
			sortBy = 'createdAt',
			sortOrder = 'desc'
		} = filters

		// 1. Получаем ID избранных блоков пользователя
		const favoriteBlockIds = await this.getFavoriteBlockIds(userId)

		// 2. Строим условия фильтрации
		const commonConditions = this.buildFilterConditions(
			tags,
			search,
			userId,
			favoritesOnly,
			favoriteBlockIds
		)

		const orderBy = { [sortBy]: sortOrder }
		const include = {
			tags: true,
			preview: true
		}

		// 3. Получаем блоки
		const [userBlocksRaw, systemBlocksRaw] = await this.prisma.$transaction(
			[
				this.prisma.reusableBlock.findMany({
					where: {
						userId,
						isSystem: false,
						AND: commonConditions
					},
					include,
					orderBy
				}),
				this.prisma.reusableBlock.findMany({
					where: {
						isSystem: true,
						AND: commonConditions
					},
					include,
					orderBy
				})
			]
		)

		// 4. Разделяем на группы и маппим
		const allUserBlocks = userBlocksRaw.map(block =>
			this.mapToListItem(block as BlockWithDetails, favoriteBlockIds)
		)
		const allSystemBlocks = systemBlocksRaw.map(block =>
			this.mapToListItem(block as BlockWithDetails, favoriteBlockIds)
		)

		// 5. Группируем по избранному
		const favoriteBlocks: BlockListItemDto[] = []
		const userBlocks: BlockListItemDto[] = []
		const systemBlocks: BlockListItemDto[] = []

		allUserBlocks.forEach(block => {
			if (block.isFavorite) {
				favoriteBlocks.push(block)
			} else {
				userBlocks.push(block)
			}
		})

		allSystemBlocks.forEach(block => {
			if (block.isFavorite) {
				favoriteBlocks.push(block)
			} else {
				systemBlocks.push(block)
			}
		})

		// 6. Получаем статистику
		const stats = await this.getBlocksStats(userId)

		return {
			favoriteBlocks,
			userBlocks,
			systemBlocks,
			stats
		}
	}

	private async getFavoriteBlockIds(userId: string): Promise<string[]> {
		const favorites = await this.prisma.favorite.findMany({
			where: {
				userId,
				reusableBlockId: { not: null }
			},
			select: { reusableBlockId: true }
		})

		return favorites.map(f => f.reusableBlockId).filter(Boolean)
	}

	private buildFilterConditions(
		tags: string[] | undefined,
		search: string | undefined,
		userId: string,
		favoritesOnly: boolean | undefined,
		favoriteBlockIds: string[]
	): Prisma.ReusableBlockWhereInput[] {
		const conditions: Prisma.ReusableBlockWhereInput[] = []

		if (tags && tags.length > 0) {
			conditions.push({
				tags: {
					some: {
						slug: { in: tags },
						OR: [{ userId }, { userId: null }]
					}
				}
			})
		}

		if (favoritesOnly) {
			conditions.push({
				id: { in: favoriteBlockIds }
			})
		}

		if (search) {
			conditions.push({
				OR: [
					{
						name: {
							contains: search,
							mode: 'insensitive'
						}
					},
					{
						tags: {
							some: {
								name: {
									contains: search,
									mode: 'insensitive'
								}
							}
						}
					}
				]
			})
		}

		return conditions
	}

	private async getBlocksStats(userId: string) {
		const [totalUserBlocks, totalSystemBlocks, totalFavorites] =
			await this.prisma.$transaction([
				this.prisma.reusableBlock.count({
					where: { userId, isSystem: false }
				}),
				this.prisma.reusableBlock.count({
					where: { isSystem: true }
				}),
				this.prisma.favorite.count({
					where: {
						userId,
						reusableBlockId: { not: null }
					}
				})
			])

		return {
			totalUserBlocks,
			totalSystemBlocks,
			totalFavorites
		}
	}

	private mapToListItem(
		block: BlockWithDetails,
		favoriteBlockIds: string[]
	): BlockListItemDto {
		return {
			id: block.id,
			name: block.name,
			isSystem: block.isSystem,
			previewUrl: block.preview
				? getPublicUrl(
						this.s3Configuration.bucketName,
						block.preview.storageKey,
						{
							endpoint: this.s3Configuration.endpoint,
							publicEndpoint: this.s3Configuration.publicEndpoint,
							region: this.s3Configuration.region
						}
					)
				: null,
			tags: block.tags.map(tag => ({
				id: tag.id,
				name: tag.name,
				slug: tag.slug
			})),
			isFavorite: favoriteBlockIds.includes(block.id)
		}
	}
}
