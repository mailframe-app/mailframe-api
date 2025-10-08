import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class GetDeletedFieldsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string) {
		// Получаем все удаленные поля пользователя
		const deletedFields =
			await this.prisma.userContactFieldDefinition.findMany({
				where: {
					userId,
					isDeleted: true
				},
				orderBy: {
					deletedAt: 'desc' // Сначала недавно удаленные
				}
			})

		return {
			success: true,
			deletedFields: deletedFields.map(field => ({
				id: field.id,
				name: field.name,
				key: field.key,
				fieldType: field.fieldType,
				isRequired: field.isRequired,
				isSystem: field.isSystem,
				sortOrder: field.sortOrder,
				columnWidth: field.columnWidth,
				fieldMetadata: field.fieldMetadata,
				deletedAt: field.deletedAt,
				createdAt: field.createdAt
			}))
		}
	}
}
