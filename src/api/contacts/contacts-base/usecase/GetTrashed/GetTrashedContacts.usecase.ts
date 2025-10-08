import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { Contact, Prisma } from '@/generated/client'

import {
	GetContactsQueryDto,
	GetTrashedContactsResponseDto,
	TrashedContactListItemDto
} from '../../dtos'

@Injectable()
export class GetTrashedContactsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		params: GetContactsQueryDto
	): Promise<GetTrashedContactsResponseDto> {
		const {
			page = 1,
			limit = 25,
			sortBy = 'deletedAt',
			sortOrder = 'desc',
			search
		} = params

		const skip = (page - 1) * limit
		const where: Prisma.ContactWhereInput = {
			userId,
			isDeleted: true
		}

		if (search) {
			where.email = { contains: search, mode: 'insensitive' }
		}

		const [trashedContacts, total] = await this.prisma.$transaction([
			this.prisma.contact.findMany({
				where,
				orderBy: {
					[sortBy]: sortOrder
				},
				skip,
				take: limit
			}),
			this.prisma.contact.count({ where })
		])

		const formattedContacts: TrashedContactListItemDto[] = trashedContacts
			.filter(
				(contact): contact is Contact & { deletedAt: Date } =>
					contact.deletedAt !== null
			)
			.map(contact => ({
				id: contact.id,
				email: contact.email,
				deletedAt: contact.deletedAt
			}))

		return {
			contacts: formattedContacts,
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit)
			}
		}
	}
}
