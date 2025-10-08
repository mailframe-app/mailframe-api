import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

export interface PermanentDeleteFieldResponseDto {
	success: boolean
	message: string
	deletedFieldId: string
	deletedDataCount: number
}

@Injectable()
export class PermanentDeleteFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fieldId: string
	): Promise<PermanentDeleteFieldResponseDto> {
		// Находим удаленное поле
		const deletedField =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					id: fieldId,
					userId: userId,
					isDeleted: true // Можно физически удалить только уже мягко удаленные поля
				}
			})

		if (!deletedField) {
			throw new NotFoundException('Удаленное поле не найдено')
		}

		// Проверяем, что это не системное поле (дополнительная защита)
		if (deletedField.isSystem) {
			throw new ForbiddenException(
				`Нельзя физически удалить системное поле '${deletedField.key}'`
			)
		}

		// Физически удаляем поле и все связанные данные в транзакции
		const result = await this.prisma.$transaction(async tx => {
			// 1. Подсчитываем количество данных для удаления
			const dataCount = await tx.contactField.count({
				where: {
					fieldDefinitionId: fieldId
				}
			})

			// 2. Удаляем все значения этого поля у контактов
			await tx.contactField.deleteMany({
				where: {
					fieldDefinitionId: fieldId
				}
			})

			// 3. Физически удаляем определение поля
			await tx.userContactFieldDefinition.delete({
				where: {
					id: fieldId
				}
			})

			return { deletedDataCount: dataCount }
		})

		return {
			success: true,
			message: `Поле '${deletedField.name}' окончательно удалено из системы`,
			deletedFieldId: fieldId,
			deletedDataCount: result.deletedDataCount
		}
	}
}
