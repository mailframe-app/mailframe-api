import { ConflictException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CreateGroupDto, GroupResponseDto } from '../dtos'

@Injectable()
export class CreateGroupUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: CreateGroupDto
	): Promise<GroupResponseDto> {
		const existingGroup = await this.prisma.contactGroup.findFirst({
			where: {
				userId,
				name: data.name
			}
		})

		if (existingGroup) {
			throw new ConflictException(
				`Группа с названием '${data.name}' уже существует`
			)
		}

		const newGroup = await this.prisma.contactGroup.create({
			data: {
				userId,
				name: data.name,
				description: data.description,
				color: data.color
			}
		})

		return {
			id: newGroup.id,
			name: newGroup.name,
			description: newGroup.description,
			color: newGroup.color,
			createdAt: newGroup.createdAt,
			updatedAt: newGroup.updatedAt,
			stats: {
				contactsCount: 0,
				lastUpdated: newGroup.updatedAt
			}
		}
	}
}
