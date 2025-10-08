import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

interface UpdateFieldDefinitionData {
	name?: string
	key?: string
	fieldType?: ContactFieldType
	isRequired?: boolean
	isVisible?: boolean
	columnWidth?: number
	fieldMetadata?: any
}

@Injectable()
export class UpdateFieldDefinitionUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fieldId: string,
		data: UpdateFieldDefinitionData
	) {
		// Проверяем, что поле существует и принадлежит пользователю
		const existingField =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					id: fieldId,
					userId,
					isDeleted: false
				}
			})

		if (!existingField) {
			throw new NotFoundException(`Поле не найдено: ${fieldId}`)
		}

		// Проверяем, что системные поля нельзя полностью изменять
		if (existingField.isSystem && (data.key || data.fieldType)) {
			throw new BadRequestException(
				'Нельзя изменять ключ или тип системного поля'
			)
		}

		// Если изменяется ключ, проверяем уникальность
		if (data.key && data.key !== existingField.key) {
			const keyConflict =
				await this.prisma.userContactFieldDefinition.findFirst({
					where: {
						userId,
						key: data.key,
						isDeleted: false,
						id: { not: fieldId }
					}
				})

			if (keyConflict) {
				throw new ConflictException(
					`Поле с ключом '${data.key}' уже существует`
				)
			}
		}

		// Подготавливаем данные для обновления
		const updateData: any = {}

		if (data.name !== undefined) updateData.name = data.name.trim()
		if (data.key !== undefined) updateData.key = data.key.trim()
		if (data.fieldType !== undefined) updateData.fieldType = data.fieldType
		if (data.isRequired !== undefined)
			updateData.isRequired = data.isRequired
		if (data.isVisible !== undefined) updateData.isVisible = data.isVisible
		if (data.columnWidth !== undefined)
			updateData.columnWidth = data.columnWidth
		if (data.fieldMetadata !== undefined)
			updateData.fieldMetadata = data.fieldMetadata

		// Обновляем поле
		const updatedField =
			await this.prisma.userContactFieldDefinition.update({
				where: { id: fieldId },
				data: updateData
			})

		return {
			success: true,
			message: 'Поле успешно обновлено',
			field: {
				id: updatedField.id,
				name: updatedField.name,
				key: updatedField.key,
				fieldType: updatedField.fieldType,
				isRequired: updatedField.isRequired,
				isVisible: updatedField.isVisible,
				sortOrder: updatedField.sortOrder,
				columnWidth: updatedField.columnWidth,
				isSystem: updatedField.isSystem,
				fieldMetadata: updatedField.fieldMetadata
			}
		}
	}
}
