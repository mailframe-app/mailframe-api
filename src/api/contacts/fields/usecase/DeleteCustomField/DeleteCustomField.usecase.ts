import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

export interface DeleteFieldResponseDto {
	success: boolean
	message: string
	deletedFieldId: string
}

@Injectable()
export class DeleteCustomFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fieldId: string
	): Promise<DeleteFieldResponseDto> {
		// Находим поле и проверяем принадлежность пользователю
		const field = await this.prisma.userContactFieldDefinition.findFirst({
			where: {
				id: fieldId,
				userId: userId,
				isDeleted: false // Проверяем что поле не было удалено ранее
			}
		})

		if (!field) {
			throw new NotFoundException(`Поле с ID '${fieldId}' не найдено`)
		}

		// Проверяем, что это не системное поле
		if (field.isSystem) {
			throw new ForbiddenException(
				`Нельзя удалить системное поле '${field.key}'`
			)
		}

		// Выполняем мягкое удаление поля в транзакции
		await this.prisma.$transaction(async tx => {
			// 1. Мягкое удаление поля
			await tx.userContactFieldDefinition.update({
				where: {
					id: fieldId
				},
				data: {
					isDeleted: true,
					deletedAt: new Date(),
					isVisible: false // Скрываем поле из интерфейса
				}
			})

			// 2. Пересчитываем sortOrder для оставшихся видимых полей
			const remainingFields =
				await tx.userContactFieldDefinition.findMany({
					where: {
						userId: userId,
						isDeleted: false,
						sortOrder: {
							gt: field.sortOrder
						}
					},
					orderBy: {
						sortOrder: 'asc'
					}
				})

			// Сдвигаем sortOrder на -1 для всех полей после удаленного
			for (let i = 0; i < remainingFields.length; i++) {
				await tx.userContactFieldDefinition.update({
					where: {
						id: remainingFields[i].id
					},
					data: {
						sortOrder: field.sortOrder + i
					}
				})
			}
		})

		return {
			success: true,
			message: `Поле '${field.name}' успешно удалено`,
			deletedFieldId: fieldId
		}
	}
}
