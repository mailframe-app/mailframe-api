import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BlockContentDto } from '../../dtos/block-content.dto'

@Injectable()
export class GetBlockContentUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(blockId: string, userId: string): Promise<BlockContentDto> {
		const block = await this.prisma.reusableBlock.findFirst({
			where: {
				id: blockId,
				OR: [
					{ userId }, // Пользовательский блок
					{ isSystem: true } // Системный блок
				]
			},
			select: {
				id: true,
				content: true
			}
		})

		if (!block) {
			throw new NotFoundException('Блок не найден')
		}

		return {
			id: block.id,
			content: block.content as object
		}
	}
}
