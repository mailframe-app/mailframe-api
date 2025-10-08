import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GroupsResponseDto } from '../dtos'

interface GetGroupsOptions {
	search?: string
	sortBy?: 'name' | 'createdAt' | 'updatedAt'
	order?: 'asc' | 'desc'
	page?: number
	limit?: number
}

@Injectable()
export class GetGroupsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		options: GetGroupsOptions = {}
	): Promise<GroupsResponseDto> {
		const {
			search,
			sortBy = 'name',
			order = 'asc',
			page = 1,
			limit = 20
		} = options

		const where = {
			userId,
			...(search && {
				name: {
					contains: search,
					mode: 'insensitive' as const
				}
			})
		}

		const [groups, total] = await this.prisma.$transaction([
			this.prisma.contactGroup.findMany({
				where,
				orderBy: {
					[sortBy]: order
				},
				take: limit,
				skip: (page - 1) * limit
			}),
			this.prisma.contactGroup.count({ where })
		])

		// Подсчёт количества контактов в группах с учётом только не удалённых контактов
		let countsMap = new Map<string, number>()
		if (groups.length > 0) {
			const groupIds = groups.map(g => g.id)
			const counts = await this.prisma.contactGroupMember.groupBy({
				by: ['groupId'],
				where: {
					groupId: { in: groupIds },
					contact: { isDeleted: false }
				},
				_count: { _all: true }
			})
			countsMap = new Map(counts.map(c => [c.groupId, c._count._all]))
		}

		const items = groups.map(group => ({
			id: group.id,
			name: group.name,
			description: group.description,
			color: group.color,
			createdAt: group.createdAt,
			updatedAt: group.updatedAt,
			stats: {
				contactsCount: countsMap.get(group.id) ?? 0,
				lastUpdated: group.updatedAt
			}
		}))

		return {
			items,
			total
		}
	}
}
