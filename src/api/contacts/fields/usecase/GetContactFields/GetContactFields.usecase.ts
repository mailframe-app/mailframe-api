import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { InitializeUserContactFieldsUsecase } from '../InitializeUserContactFields/InitializeUserContactFields.usecase'

@Injectable()
export class GetContactFieldsUsecase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly initializeFieldsUsecase: InitializeUserContactFieldsUsecase
	) {}

	async execute(userId: string) {
		// Проверяем, инициализированы ли поля пользователя
		await this.initializeFieldsUsecase.execute(userId)

		// Получаем все поля пользователя
		const fields = await this.prisma.userContactFieldDefinition.findMany({
			where: {
				userId,
				isDeleted: false
			},
			orderBy: {
				sortOrder: 'asc'
			}
		})

		// Возвращаем только статические метаданные из базы
		return {
			fields: fields.map(field => ({
				id: field.id,
				key: field.key,
				name: field.name,
				fieldType: field.fieldType,
				isRequired: field.isRequired,
				isSystem: field.isSystem,
				isVisible: field.isVisible,
				sortOrder: field.sortOrder,
				columnWidth: field.columnWidth,
				isResizable: field.isResizable,
				isSortable: field.isSortable,
				fieldMetadata: field.fieldMetadata
			}))
		}
	}
}
