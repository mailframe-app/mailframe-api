import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import {
	Contact,
	ContactField,
	ContactGroup,
	ContactGroupMember,
	ContactStatus,
	Prisma,
	UserContactFieldDefinition
} from '@/generated/client'

import {
	ContactGroupSummaryDto,
	ContactListItemDto,
	GetContactsQueryDto,
	GetContactsResponseDto
} from '../../dtos'

type ContactWithDetails = Contact & {
	contactFields: (ContactField & {
		fieldDefinition: UserContactFieldDefinition
	})[]
	contactGroups: (ContactGroupMember & {
		group: ContactGroup
	})[]
}

@Injectable()
export class GetContactsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		params: GetContactsQueryDto
	): Promise<GetContactsResponseDto> {
		const { sortBy = 'createdAt' } = params

		const isCustomFieldSort = ![
			'email',
			'createdAt',
			'status',
			'engagementScore'
		].includes(sortBy)

		if (isCustomFieldSort) {
			return this.getContactsSortedByCustomField(userId, params)
		}

		return this.getContactsSortedByStandardField(userId, params)
	}

	private async getContactsSortedByCustomField(
		userId: string,
		params: GetContactsQueryDto
	) {
		const {
			page = 1,
			limit = 25,
			search,
			sortBy,
			sortOrder = 'desc',
			filters,
			groupId
		} = params

		const skip = (page - 1) * limit
		const where = this.buildWhereClause(userId, search, filters, groupId)

		const contactsWithCustomField = await this.prisma.contact.findMany({
			where: {
				...where,
				contactFields: {
					some: {
						fieldDefinition: {
							key: sortBy
						}
					}
				}
			},
			select: {
				id: true,
				contactFields: {
					where: {
						fieldDefinition: {
							key: sortBy
						}
					},
					select: {
						value: true
					},
					take: 1
				}
			}
		})

		const sortedIdsWithField = contactsWithCustomField
			.sort((a, b) => {
				const aValue = a.contactFields[0]?.value || ''
				const bValue = b.contactFields[0]?.value || ''
				const comparison = aValue.localeCompare(bValue, undefined, {
					numeric: true,
					sensitivity: 'base'
				})
				return sortOrder === 'asc' ? comparison : -comparison
			})
			.map(c => c.id)

		const contactsWithoutCustomField = await this.prisma.contact.findMany({
			where: {
				...where,
				contactFields: {
					none: {
						fieldDefinition: {
							key: sortBy
						}
					}
				}
			},
			select: { id: true },
			orderBy: { createdAt: 'desc' }
		})

		const idsWithoutField = contactsWithoutCustomField.map(c => c.id)

		const allSortedIds =
			sortOrder === 'asc'
				? [...idsWithoutField, ...sortedIdsWithField]
				: [...sortedIdsWithField, ...idsWithoutField]

		const total = allSortedIds.length
		const paginatedIds = allSortedIds.slice(skip, skip + limit)

		const contactsData = await this.prisma.contact.findMany({
			where: { id: { in: paginatedIds } },
			include: this.getInclude()
		})

		const contactsMap = new Map(
			(contactsData as ContactWithDetails[]).map(c => [c.id, c])
		)
		const contacts = paginatedIds
			.map(id => contactsMap.get(id))
			.filter((contact): contact is ContactWithDetails =>
				Boolean(contact)
			)

		const formattedContacts = this.formatContacts(contacts)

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

	private async getContactsSortedByStandardField(
		userId: string,
		params: GetContactsQueryDto
	) {
		const {
			page = 1,
			limit = 25,
			search,
			sortBy = 'createdAt',
			sortOrder = 'desc',
			filters,
			groupId
		} = params

		const skip = (page - 1) * limit
		const where = this.buildWhereClause(userId, search, filters, groupId)
		const orderBy = this.getOrderBy(sortBy, sortOrder)

		const [contacts, total] = (await this.prisma.$transaction([
			this.prisma.contact.findMany({
				where,
				include: this.getInclude(),
				orderBy,
				skip,
				take: limit
			}),
			this.prisma.contact.count({ where })
		])) as [ContactWithDetails[], number]

		const formattedContacts = this.formatContacts(contacts)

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

	private getInclude() {
		return {
			contactFields: {
				include: {
					fieldDefinition: true
				}
			},
			contactGroups: {
				include: {
					group: true
				}
			}
		}
	}

	private buildWhereClause(
		userId: string,
		search?: string,
		filters?: string,
		groupId?: string
	): Prisma.ContactWhereInput {
		const where: Prisma.ContactWhereInput = {
			userId,
			isDeleted: false
		}

		if (groupId) {
			where.contactGroups = {
				some: {
					groupId
				}
			}
		}

		if (search) {
			where.OR = [
				{ email: { contains: search, mode: 'insensitive' } },
				{
					contactFields: {
						some: {
							value: { contains: search, mode: 'insensitive' }
						}
					}
				}
			]
		}

		if (filters) {
			try {
				const parsedFilters = JSON.parse(filters) as Record<
					string,
					unknown
				>
				const andConditions: Prisma.ContactWhereInput[] = []

				for (const [key, values] of Object.entries(parsedFilters)) {
					if (Array.isArray(values) && values.length > 0) {
						if (key === 'status') {
							andConditions.push({
								status: { in: values as ContactStatus[] }
							})
						} else if (key === 'groupIds') {
							andConditions.push({
								contactGroups: {
									some: {
										groupId: { in: values as string[] }
									}
								}
							})
						} else {
							andConditions.push({
								contactFields: {
									some: {
										fieldDefinition: { key },
										value: { in: values as string[] }
									}
								}
							})
						}
					}
				}
				if (andConditions.length > 0) {
					where.AND = andConditions
				}
			} catch {
				// Ignore invalid JSON
			}
		}

		return where
	}

	private getOrderBy(
		sortBy: string,
		sortOrder: 'asc' | 'desc'
	): Prisma.ContactOrderByWithRelationInput {
		if (
			['email', 'createdAt', 'status', 'engagementScore'].includes(sortBy)
		) {
			return { [sortBy]: sortOrder }
		}
		return { createdAt: 'desc' }
	}

	private sortContacts(
		contacts: ContactWithDetails[],
		sortBy: string,
		sortOrder: 'asc' | 'desc'
	): ContactWithDetails[] {
		if (
			['email', 'createdAt', 'status', 'engagementScore'].includes(sortBy)
		) {
			// Already sorted by Prisma
			return contacts
		}

		return [...contacts].sort((a, b) => {
			const aValue =
				a.contactFields.find(f => f.fieldDefinition.key === sortBy)
					?.value || ''
			const bValue =
				b.contactFields.find(f => f.fieldDefinition.key === sortBy)
					?.value || ''

			const comparison = aValue.localeCompare(bValue, undefined, {
				numeric: true,
				sensitivity: 'base'
			})

			return sortOrder === 'asc' ? comparison : -comparison
		})
	}

	private formatContacts(
		contacts: ContactWithDetails[]
	): ContactListItemDto[] {
		return contacts.map(contact => {
			const flatContact: ContactListItemDto = {
				id: contact.id,
				email: contact.email,
				status: contact.status,
				engagementScore: contact.engagementScore,
				groups: [] // Initialize with empty array
			}

			contact.contactFields.forEach(field => {
				flatContact[field.fieldDefinition.key] = field.value
			})

			flatContact.groups = contact.contactGroups.map(
				(cg): ContactGroupSummaryDto => ({
					id: cg.group.id,
					name: cg.group.name,
					color: cg.group.color
				})
			)

			return flatContact
		})
	}
}
