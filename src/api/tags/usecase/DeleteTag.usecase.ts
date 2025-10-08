import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class DeleteTagUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		tagId: string,
		userId: string
	): Promise<{ success: boolean }> {
		const tag = await this.prisma.templateTag.findFirst({
			where: { id: tagId, userId }
		})

		if (!tag) {
			throw new NotFoundException('Тег не найден')
		}

		await this.prisma.templateTag.delete({
			where: { id: tagId }
		})

		return { success: true }
	}
}
