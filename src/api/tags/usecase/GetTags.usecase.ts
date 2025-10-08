import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GetTagsFilterDto, TagResponseDto } from '../dtos'

@Injectable()
export class GetTagsUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		filters: GetTagsFilterDto,
		userId: string
	): Promise<TagResponseDto[]> {
		const { type } = filters

		const tags = await this.prisma.templateTag.findMany({
			where: {
				OR: [{ userId }, { userId: null }],
				type: {
					startsWith: type === 'blocks' ? 'block' : 'template'
				}
			},
			include: {
				_count: {
					select: {
						reusableBlocks: type === 'blocks',
						templates: type === 'templates'
					}
				}
			},
			orderBy: { name: 'asc' }
		})

		return tags.map(tag => ({
			id: tag.id,
			name: tag.name,
			slug: tag.slug,
			type: tag.type as 'template' | 'block',
			usageCount:
				type === 'blocks'
					? tag._count.reusableBlocks
					: tag._count.templates
		}))
	}
}
