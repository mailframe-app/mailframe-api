import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

export interface ReorderFieldsRequest {
	/** Массив ID полей в новом порядке */
	fieldIds: string[]
}

export interface ReorderFieldsResponseDto {
	success: boolean
	message: string
	reorderedFields: Array<{
		id: string
		name: string
		key: string
		sortOrder: number
	}>
}

@Injectable()
export class ReorderFieldsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		request: ReorderFieldsRequest
	): Promise<ReorderFieldsResponseDto> {
		const { fieldIds } = request

		if (!fieldIds || fieldIds.length === 0) {
			throw new BadRequestException('Список полей не может быть пустым')
		}

		// Проверяем, что все поля принадлежат пользователю и не удалены
		const userFields =
			await this.prisma.userContactFieldDefinition.findMany({
				where: {
					userId: userId,
					isDeleted: false
				},
				select: {
					id: true,
					name: true,
					key: true,
					isSystem: true,
					sortOrder: true
				},
				orderBy: {
					sortOrder: 'asc'
				}
			})

		const userFieldIds = userFields.map(field => field.id)

		// Проверяем, что все переданные ID существуют у пользователя
		const invalidIds = fieldIds.filter(id => !userFieldIds.includes(id))
		if (invalidIds.length > 0) {
			throw new NotFoundException(
				`Поля не найдены: ${invalidIds.join(', ')}`
			)
		}

		// Проверяем, что переданы все поля пользователя (не больше, не меньше)
		if (fieldIds.length !== userFields.length) {
			throw new BadRequestException(
				`Количество полей не совпадает. Ожидается ${userFields.length}, получено ${fieldIds.length}`
			)
		}

		// Проверяем на дубликаты
		const uniqueIds = new Set(fieldIds)
		if (uniqueIds.size !== fieldIds.length) {
			throw new BadRequestException('Список полей содержит дубликаты')
		}

		// Обновляем порядок полей в транзакции
		const reorderedFields = await this.prisma.$transaction(async tx => {
			const updates = []

			for (let i = 0; i < fieldIds.length; i++) {
				const fieldId = fieldIds[i]
				const newSortOrder = i

				// Обновляем sortOrder для поля
				await tx.userContactFieldDefinition.update({
					where: {
						id: fieldId
					},
					data: {
						sortOrder: newSortOrder
					}
				})

				// Находим информацию о поле для ответа
				const field = userFields.find(f => f.id === fieldId)
				if (field) {
					updates.push({
						id: field.id,
						name: field.name,
						key: field.key,
						sortOrder: newSortOrder
					})
				}
			}

			return updates
		})

		return {
			success: true,
			message: `Порядок ${reorderedFields.length} полей успешно обновлен`,
			reorderedFields
		}
	}
}
