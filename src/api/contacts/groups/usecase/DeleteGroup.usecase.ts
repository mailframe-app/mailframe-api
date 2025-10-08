import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class DeleteGroupUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, groupId: string): Promise<void> {
		const group = await this.prisma.contactGroup.findUnique({
			where: {
				id: groupId,
				userId
			}
		})

		if (!group) {
			throw new NotFoundException('Группа не найдена')
		}

		await this.prisma.contactGroup.delete({
			where: {
				id: groupId
			}
		})
	}
}
