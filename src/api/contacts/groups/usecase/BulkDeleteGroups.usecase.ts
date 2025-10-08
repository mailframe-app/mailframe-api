import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkDeleteGroupsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		groupIds: string[]
	): Promise<BulkOperationResponseDto> {
		const groupsToDelete = await this.prisma.contactGroup.findMany({
			where: {
				id: {
					in: groupIds
				},
				userId
			},
			select: {
				id: true
			}
		})

		const foundIds = groupsToDelete.map(g => g.id)
		const failedIds = groupIds.filter(id => !foundIds.includes(id))

		if (foundIds.length === 0) {
			return {
				success: true,
				processed: 0,
				failed: groupIds.length,
				failedIds
			}
		}

		const result = await this.prisma.contactGroup.deleteMany({
			where: {
				id: {
					in: foundIds
				}
			}
		})

		return {
			success: true,
			processed: result.count,
			failed: failedIds.length,
			failedIds
		}
	}
}
