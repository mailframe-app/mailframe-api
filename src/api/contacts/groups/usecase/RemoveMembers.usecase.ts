import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GroupMembershipResponseDto } from '../dtos'

@Injectable()
export class RemoveMembersUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		groupId: string,
		contactIds: string[]
	): Promise<GroupMembershipResponseDto> {
		const group = await this.prisma.contactGroup.findUnique({
			where: {
				id: groupId,
				userId
			}
		})

		if (!group) {
			throw new NotFoundException('Группа не найдена')
		}

		const result = await this.prisma.contactGroupMember.deleteMany({
			where: {
				groupId,
				contactId: {
					in: contactIds
				}
			}
		})

		return {
			success: true,
			removed: result.count
		}
	}
}
