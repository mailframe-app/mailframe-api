import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class RestoreFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, fieldId: string) {
		// Находим удаленное поле
		const deletedField =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					id: fieldId,
					userId,
					isDeleted: true
				}
			})

		if (!deletedField) {
			throw new NotFoundException('Удаленное поле не найдено')
		}

		// Проверяем, что ключ поля не конфликтует с существующими активными полями
		const keyConflict =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					userId,
					key: deletedField.key,
					isDeleted: false
				}
			})

		if (keyConflict) {
			throw new ConflictException(
				`Поле с ключом '${deletedField.key}' уже существует среди активных полей`
			)
		}

		// Восстанавливаем поле в транзакции
		const restoredField = await this.prisma.$transaction(async tx => {
			// Получаем максимальный sortOrder среди активных полей
			const maxSortOrder = await tx.userContactFieldDefinition.findFirst({
				where: {
					userId,
					isDeleted: false
				},
				orderBy: {
					sortOrder: 'desc'
				},
				select: {
					sortOrder: true
				}
			})

			const nextSortOrder = (maxSortOrder?.sortOrder ?? -1) + 1

			// Восстанавливаем поле
			return await tx.userContactFieldDefinition.update({
				where: {
					id: fieldId
				},
				data: {
					isDeleted: false,
					deletedAt: null,
					isVisible: true, // Делаем поле видимым
					sortOrder: nextSortOrder // Ставим в конец списка
				}
			})
		})

		return {
			success: true,
			message: `Поле '${restoredField.name}' успешно восстановлено`,
			field: {
				id: restoredField.id,
				name: restoredField.name,
				key: restoredField.key,
				fieldType: restoredField.fieldType,
				isRequired: restoredField.isRequired,
				isVisible: restoredField.isVisible,
				sortOrder: restoredField.sortOrder,
				columnWidth: restoredField.columnWidth,
				isSystem: restoredField.isSystem,
				fieldMetadata: restoredField.fieldMetadata
			}
		}
	}
}
