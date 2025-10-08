import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { ContactResponseDto } from '../../dtos'

@Injectable()
export class GetContactByIdUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		contactId: string
	): Promise<ContactResponseDto> {
		const contact = await this.prisma.contact.findFirst({
			where: {
				id: contactId,
				userId,
				isDeleted: false // Ищем только активные контакты
			},
			include: {
				contactFields: {
					include: {
						fieldDefinition: true
					},
					orderBy: {
						fieldDefinition: {
							sortOrder: 'asc'
						}
					}
				},
				contactGroups: {
					include: {
						group: true
					}
				}
			}
		})

		if (!contact) {
			throw new NotFoundException('Контакт не найден')
		}

		return {
			id: contact.id,
			email: contact.email,
			status: contact.status,
			engagementScore: contact.engagementScore,
			lastActivityAt: contact.lastActivityAt,
			createdAt: contact.createdAt,
			updatedAt: contact.updatedAt,
			fields: contact.contactFields.map(cf => ({
				fieldKey: cf.fieldDefinition.key,
				fieldName: cf.fieldDefinition.name,
				fieldType: cf.fieldDefinition.fieldType,
				value: cf.value
			})),
			groups: contact.contactGroups.map(cg => ({
				id: cg.group.id,
				name: cg.group.name,
				color: cg.group.color
			}))
		}
	}
}
