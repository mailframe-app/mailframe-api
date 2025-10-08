import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GroupResponseDto, UpdateGroupDto } from '../dtos'

@Injectable()
export class UpdateGroupUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		groupId: string,
		data: UpdateGroupDto
	): Promise<GroupResponseDto> {
		const group = await this.prisma.contactGroup.findUnique({
			where: {
				id: groupId,
				userId
			},
			include: {
				_count: {
					select: {
						contactMembers: true
					}
				}
			}
		})

		if (!group) {
			throw new NotFoundException('Группа не найдена')
		}

		if (data.name && data.name !== group.name) {
			const existingGroup = await this.prisma.contactGroup.findFirst({
				where: {
					userId,
					name: data.name,
					id: {
						not: groupId
					}
				}
			})

			if (existingGroup) {
				throw new ConflictException(
					`Группа с названием '${data.name}' уже существует`
				)
			}
		}

		const updatedGroup = await this.prisma.contactGroup.update({
			where: {
				id: groupId
			},
			data: {
				name: data.name,
				description: data.description,
				color: data.color
			}
		})

		return {
			id: updatedGroup.id,
			name: updatedGroup.name,
			description: updatedGroup.description,
			color: updatedGroup.color,
			createdAt: updatedGroup.createdAt,
			updatedAt: updatedGroup.updatedAt,
			stats: {
				contactsCount: group._count.contactMembers,
				lastUpdated: updatedGroup.updatedAt
			}
		}
	}
}
