import {
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { getPublicUrl } from '@/core/storage/utils'

import { BlockResponseDto, UpdateBlockDto } from '../dtos'

@Injectable()
export class UpdateBlockUseCase {
	constructor(
		private readonly prisma: PrismaService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		id: string,
		dto: UpdateBlockDto,
		userId: string
	): Promise<BlockResponseDto> {
		const blockToUpdate = await this.prisma.reusableBlock.findUnique({
			where: { id }
		})

		if (!blockToUpdate) {
			throw new NotFoundException('Блок не найден')
		}

		if (blockToUpdate.userId !== userId || blockToUpdate.isSystem) {
			throw new ForbiddenException('Вы не можете редактировать этот блок')
		}

		const updatedBlock = await this.prisma.reusableBlock.update({
			where: { id },
			data: {
				name: dto.name,
				tags: dto.tags
					? { set: dto.tags.map(tagId => ({ id: tagId })) }
					: undefined
			},
			include: {
				tags: true,
				preview: true,
				_count: {
					select: {
						favorites: { where: { userId } }
					}
				}
			}
		})

		return {
			id: updatedBlock.id,
			name: updatedBlock.name,
			content: updatedBlock.content as object,
			isSystem: updatedBlock.isSystem,
			previewUrl: updatedBlock.preview
				? getPublicUrl(
						this.s3Configuration.bucketName,
						updatedBlock.preview.storageKey,
						{
							endpoint: this.s3Configuration.endpoint,
							publicEndpoint: this.s3Configuration.publicEndpoint,
							region: this.s3Configuration.region
						}
					)
				: null,
			tags: updatedBlock.tags.map(tag => ({
				id: tag.id,
				name: tag.name,
				slug: tag.slug
			})),
			isFavorite: updatedBlock._count.favorites > 0,
			createdAt: updatedBlock.createdAt,
			updatedAt: updatedBlock.updatedAt
		}
	}
}
