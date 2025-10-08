import { ConflictException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType, Prisma } from '@/generated/client'

interface FieldMetadata {
	options?: Array<{ value: string; label: string }>
	allowMultiple?: boolean
	disableSuggestions?: boolean
}

interface CreateCustomFieldData {
	name: string
	key: string
	fieldType: ContactFieldType
	isRequired?: boolean
	isVisible?: boolean
	columnWidth?: number
	fieldMetadata?: FieldMetadata | null
}

@Injectable()
export class CreateCustomFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, data: CreateCustomFieldData) {
		// Проверяем уникальность ключа у пользователя
		const existingField =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					userId,
					key: data.key,
					isDeleted: false
				}
			})

		if (existingField) {
			throw new ConflictException(
				`Поле с ключом '${data.key}' уже существует`
			)
		}

		// Получаем максимальный sortOrder для установки нового поля в конец
		const maxSortOrder =
			await this.prisma.userContactFieldDefinition.findFirst({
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

		// Создаем новое поле
		const newField = await this.prisma.userContactFieldDefinition.create({
			data: {
				userId,
				name: data.name.trim(),
				key: data.key.trim(),
				fieldType: data.fieldType,
				isRequired: data.isRequired ?? false,
				isVisible: data.isVisible ?? true,
				columnWidth: data.columnWidth ?? 150,
				sortOrder: nextSortOrder,
				isSystem: false, // Пользовательские поля всегда не системные
				fieldMetadata:
					(data.fieldMetadata as Prisma.InputJsonObject) || null
			}
		})

		return {
			success: true,
			message: 'Поле успешно создано',
			field: {
				id: newField.id,
				name: newField.name,
				key: newField.key,
				fieldType: newField.fieldType,
				isRequired: newField.isRequired,
				isVisible: newField.isVisible,
				sortOrder: newField.sortOrder,
				columnWidth: newField.columnWidth,
				isSystem: newField.isSystem,
				fieldMetadata: newField.fieldMetadata
			}
		}
	}
}
