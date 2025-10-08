import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { BulkUpdateGroupsDto, ContactsBulkOperationResponseDto } from '../dtos'

@Injectable()
export class BulkRemoveFromGroupsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkUpdateGroupsDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contactIds, groupIds } = data

		const result = await this.prisma.contactGroupMember.deleteMany({
			where: {
				group: {
					userId: userId,
					id: { in: groupIds }
				},
				contactId: { in: contactIds }
			}
		})

		return {
			success: true,
			processed: result.count,
			failed: 0,
			errors: []
		}
	}
}
