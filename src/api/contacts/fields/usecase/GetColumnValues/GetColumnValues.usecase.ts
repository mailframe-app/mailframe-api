import { BadRequestException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class GetColumnValuesUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, fieldKey: string, search?: string) {
		// Проверяем, что поле существует у пользователя
		const fieldDefinition =
			await this.prisma.userContactFieldDefinition.findFirst({
				where: {
					userId,
					key: fieldKey,
					isDeleted: false
				}
			})

		if (!fieldDefinition) {
			throw new BadRequestException(`Поле '${fieldKey}' не найдено`)
		}

		// Если это SELECT поле, возвращаем опции из метаданных
		if (
			fieldDefinition.fieldType === 'SELECT' &&
			fieldDefinition.fieldMetadata
		) {
			const metadata = fieldDefinition.fieldMetadata as any
			const options = metadata.options || []

			// Фильтруем опции по поиску если указан
			let filteredOptions = options
			if (search) {
				const searchLower = search.toLowerCase()
				filteredOptions = options.filter(
					(option: any) =>
						option.label.toLowerCase().includes(searchLower) ||
						option.value.toLowerCase().includes(searchLower)
				)
			}

			// Подсчитываем количество контактов для каждого значения SELECT поля
			const valueCounts = await this.prisma.contactField.groupBy({
				by: ['value'],
				where: {
					contact: {
						userId
					},
					fieldDefinitionId: fieldDefinition.id,
					AND: [
						{
							value: {
								not: null
							}
						},
						{
							value: {
								not: ''
							}
						}
					]
				},
				_count: {
					value: true
				}
			})

			// Создаем мапу значение -> количество
			const countMap = new Map<string, number>()
			valueCounts.forEach(item => {
				if (item.value) {
					countMap.set(item.value, item._count.value)
				}
			})

			return {
				fieldKey,
				fieldType: fieldDefinition.fieldType,
				values: filteredOptions.map((option: any) => ({
					value: option.value,
					label: option.label,
					count: countMap.get(option.value) || 0
				}))
			}
		}

		// Для остальных типов полей получаем уникальные значения из базы
		const whereCondition: any = {
			contact: {
				userId
			},
			fieldDefinitionId: fieldDefinition.id,
			AND: [
				{
					value: {
						not: null
					}
				},
				{
					value: {
						not: ''
					}
				}
			]
		}

		// Добавляем поиск если указан
		if (search) {
			whereCondition.AND.push({
				value: {
					contains: search,
					mode: 'insensitive'
				}
			})
		}

		// Получаем уникальные значения с подсчетом
		const values = await this.prisma.contactField.groupBy({
			by: ['value'],
			where: whereCondition,
			_count: {
				value: true
			},
			orderBy: {
				_count: {
					value: 'desc'
				}
			},
			take: 50 // Ограничиваем количество значений
		})

		return {
			fieldKey,
			fieldType: fieldDefinition.fieldType,
			values: values.map(item => ({
				value: item.value,
				label: item.value,
				count: item._count.value
			}))
		}
	}
}
