import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CloneGroupDto, CloneGroupResponseDto } from '../dtos'

@Injectable()
export class CloneGroupUsecase {
	constructor(private readonly prisma: PrismaService) {}

	private async generateUniqueGroupName(
		userId: string,
		desiredName: string
	): Promise<string> {
		const baseName = desiredName.trim()
		// Получаем все имена групп пользователя, начинающиеся с baseName
		const existing = await this.prisma.contactGroup.findMany({
			where: {
				userId,
				name: { startsWith: baseName }
			},
			select: { name: true }
		})

		const existingNames = new Set(existing.map(g => g.name))
		if (!existingNames.has(baseName)) return baseName

		// Найдем следующий свободный суффикс вида "<baseName> (n)"
		let suffix = 2
		while (existingNames.has(`${baseName} (${suffix})`)) {
			suffix += 1
			// На случай огромного количества копий, ограничим цикл
			if (suffix > 1000) break
		}
		return `${baseName} (${suffix})`
	}

	async execute(
		userId: string,
		groupId: string,
		data: CloneGroupDto
	): Promise<CloneGroupResponseDto> {
		const originalGroup = await this.prisma.contactGroup.findUnique({
			where: {
				id: groupId,
				userId
			}
		})

		if (!originalGroup) {
			throw new NotFoundException('Группа не найдена')
		}

		const desiredName = data.newName || `Копия ${originalGroup.name}`
		const uniqueName = await this.generateUniqueGroupName(
			userId,
			desiredName
		)

		const newGroup = await this.prisma.contactGroup.create({
			data: {
				userId,
				name: uniqueName,
				description: originalGroup.description,
				color: originalGroup.color
			}
		})

		let contactsCopied = 0
		if (data.includeMembers) {
			const members = await this.prisma.contactGroupMember.findMany({
				where: {
					groupId
				},
				select: {
					contactId: true
				}
			})

			if (members.length > 0) {
				const memberData = members.map(m => ({
					groupId: newGroup.id,
					contactId: m.contactId
				}))

				await this.prisma.contactGroupMember.createMany({
					data: memberData,
					skipDuplicates: true
				})

				contactsCopied = members.length
			}
		}

		return {
			success: true,
			newGroupId: newGroup.id,
			newGroupName: newGroup.name,
			contactsCopied
		}
	}
}
