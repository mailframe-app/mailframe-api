import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkOperationResponseDto, MergeGroupsDto } from '../dtos'

@Injectable()
export class MergeGroupsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: MergeGroupsDto
	): Promise<BulkOperationResponseDto> {
		const { sourceGroupIds, targetGroupId, deleteSourceGroups } = data

		const targetGroup = await this.prisma.contactGroup.findUnique({
			where: {
				id: targetGroupId,
				userId
			}
		})

		if (!targetGroup) {
			throw new NotFoundException('Целевая группа не найдена')
		}

		const sourceGroups = await this.prisma.contactGroup.findMany({
			where: {
				id: {
					in: sourceGroupIds
				},
				userId
			}
		})

		if (sourceGroups.length !== sourceGroupIds.length) {
			throw new NotFoundException(
				'Одна или несколько исходных групп не найдены'
			)
		}

		const membersToMove = await this.prisma.contactGroupMember.findMany({
			where: {
				groupId: {
					in: sourceGroupIds
				}
			},
			select: {
				contactId: true
			}
		})

		const uniqueContactIds = [
			...new Set(membersToMove.map(m => m.contactId))
		]

		await this.prisma.contactGroupMember.createMany({
			data: uniqueContactIds.map(contactId => ({
				groupId: targetGroupId,
				contactId
			})),
			skipDuplicates: true
		})

		if (deleteSourceGroups) {
			await this.prisma.contactGroup.deleteMany({
				where: {
					id: {
						in: sourceGroupIds
					}
				}
			})
		}

		return {
			success: true,
			processed: sourceGroupIds.length,
			failed: 0
		}
	}
}
