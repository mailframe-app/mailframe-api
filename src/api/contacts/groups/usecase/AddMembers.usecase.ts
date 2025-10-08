import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GroupMembershipResponseDto } from '../dtos'

@Injectable()
export class AddMembersUsecase {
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

		const contacts = await this.prisma.contact.findMany({
			where: {
				id: {
					in: contactIds
				},
				userId
			},
			select: {
				id: true
			}
		})

		const foundContactIds = contacts.map(c => c.id)
		const notFoundContactIds = contactIds.filter(
			id => !foundContactIds.includes(id)
		)

		await this.prisma.contactGroupMember.createMany({
			data: foundContactIds.map(contactId => ({
				groupId,
				contactId
			})),
			skipDuplicates: true
		})

		return {
			success: true,
			added: foundContactIds.length,
			failed: notFoundContactIds.length,
			failedIds: notFoundContactIds
		}
	}
}
