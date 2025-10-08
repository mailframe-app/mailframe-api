import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

export interface TextFieldValueAnalysis {
	value: string
	count: number
	percentage: number
	normalizedValue: string
}

export interface SuggestedSelectOption {
	value: string
	label: string
	mergeValues: string[]
	totalCount: number
}

export interface AnalyzeTextFieldValuesResponse {
	success: boolean
	fieldKey: string
	fieldName: string
	totalContacts: number
	contactsWithValues: number
	emptyValues: number
	uniqueValues: TextFieldValueAnalysis[]
	suggestedOptions: SuggestedSelectOption[]
	conversionRecommendation: {
		isRecommended: boolean
		reason: string
		duplicateGroups: Array<{
			normalizedValue: string
			originalValues: string[]
			totalCount: number
		}>
	}
}

@Injectable()
export class AnalyzeTextFieldValuesUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		fieldKey: string
	): Promise<AnalyzeTextFieldValuesResponse> {
		const field = await this.prisma.userContactFieldDefinition.findFirst({
			where: {
				userId: userId,
				key: fieldKey,
				isDeleted: false
			}
		})

		if (!field) {
			throw new NotFoundException(
				`Поле с ключом '${fieldKey}' не найдено`
			)
		}

		if (
			field.fieldType !== ContactFieldType.TEXT &&
			field.fieldType !== ContactFieldType.TEXTAREA
		) {
			throw new BadRequestException(
				`Поле '${fieldKey}' имеет тип '${field.fieldType}'. Анализ поддерживается только для TEXT и TEXTAREA полей`
			)
		}

		// Получаем все контакты пользователя
		const totalContacts = await this.prisma.contact.count({
			where: { userId: userId }
		})

		// Получаем все значения этого поля
		const fieldValues = await this.prisma.contactField.findMany({
			where: {
				fieldDefinition: {
					userId: userId,
					key: fieldKey
				},
				contact: {
					userId: userId
				}
			},
			select: {
				value: true
			}
		})

		// Анализируем значения
		const analysis = this.analyzeValues(fieldValues.map(f => f.value))
		const totalContactsWithField = fieldValues.length
		const emptyValues = totalContacts - totalContactsWithField

		// Создаем предложения для SELECT опций
		const suggestedOptions = this.generateSelectOptions(
			analysis.valueGroups
		)

		// Формируем рекомендацию по конвертации
		const conversionRecommendation = this.generateConversionRecommendation(
			analysis.valueGroups,
			totalContactsWithField,
			analysis.uniqueValuesCount
		)

		return {
			success: true,
			fieldKey,
			fieldName: field.name,
			totalContacts,
			contactsWithValues: totalContactsWithField,
			emptyValues,
			uniqueValues: analysis.uniqueValues,
			suggestedOptions,
			conversionRecommendation
		}
	}

	private analyzeValues(values: string[]) {
		const valueCounts = new Map<string, number>()
		const normalizedGroups = new Map<string, Set<string>>()

		// Подсчитываем частоту значений и группируем по нормализованным версиям
		for (const value of values) {
			if (!value || value.trim() === '') continue

			const trimmedValue = value.trim()
			const normalizedValue = this.normalizeValue(trimmedValue)

			// Подсчет частоты оригинальных значений
			valueCounts.set(
				trimmedValue,
				(valueCounts.get(trimmedValue) || 0) + 1
			)

			// Группировка по нормализованным значениям
			if (!normalizedGroups.has(normalizedValue)) {
				normalizedGroups.set(normalizedValue, new Set())
			}
			normalizedGroups.get(normalizedValue).add(trimmedValue)
		}

		// Создаем анализ уникальных значений
		const uniqueValues: TextFieldValueAnalysis[] = Array.from(
			valueCounts.entries()
		)
			.map(([value, count]) => ({
				value,
				count,
				percentage:
					Math.round((count / values.length) * 100 * 100) / 100,
				normalizedValue: this.normalizeValue(value)
			}))
			.sort((a, b) => b.count - a.count) // Сортируем по убыванию частоты

		// Создаем группы для дедупликации
		const valueGroups = Array.from(normalizedGroups.entries())
			.map(([normalizedValue, originalValues]) => {
				const totalCount = Array.from(originalValues).reduce(
					(sum, val) => sum + (valueCounts.get(val) || 0),
					0
				)
				return {
					normalizedValue,
					originalValues: Array.from(originalValues),
					totalCount
				}
			})
			.sort((a, b) => b.totalCount - a.totalCount)

		return {
			uniqueValues,
			valueGroups,
			uniqueValuesCount: valueCounts.size
		}
	}

	private normalizeValue(value: string): string {
		return value
			.toLowerCase()
			.trim()
			.replace(/[^\w\s]/g, '')
			.replace(/\s+/g, ' ')
	}

	private generateSelectOptions(
		valueGroups: Array<{
			normalizedValue: string
			originalValues: string[]
			totalCount: number
		}>
	): SuggestedSelectOption[] {
		return valueGroups
			.filter(group => group.totalCount > 0)
			.slice(0, 20)
			.map(group => {
				const mostFrequentValue = group.originalValues[0]

				// Генерируем value для SELECT (kebab-case)
				const selectValue = this.generateSelectValue(
					group.normalizedValue
				)

				return {
					value: selectValue,
					label: this.capitalizeFirst(mostFrequentValue),
					mergeValues: group.originalValues,
					totalCount: group.totalCount
				}
			})
	}

	private generateSelectValue(normalizedValue: string): string {
		return normalizedValue
			.replace(/\s+/g, '_') // Пробелы в подчеркивания
			.toLowerCase()
	}

	private capitalizeFirst(str: string): string {
		return str.charAt(0).toUpperCase() + str.slice(1)
	}

	private generateConversionRecommendation(
		valueGroups: Array<{
			normalizedValue: string
			originalValues: string[]
			totalCount: number
		}>,
		totalContactsWithField: number,
		uniqueValuesCount: number
	) {
		const duplicateGroups = valueGroups.filter(
			group => group.originalValues.length > 1
		)
		const duplicatesCount = duplicateGroups.reduce(
			(sum, group) => sum + group.originalValues.length,
			0
		)

		let isRecommended = false
		let reason = ''

		if (uniqueValuesCount <= 3) {
			reason = `Слишком мало уникальных значений (${uniqueValuesCount}). SELECT поле может быть излишним`
		} else if (uniqueValuesCount > 50) {
			reason = `Слишком много уникальных значений (${uniqueValuesCount}). Рассмотрите возможность группировки или оставьте как TEXT поле`
		} else if (duplicatesCount > uniqueValuesCount * 0.3) {
			isRecommended = true
			reason = `Рекомендуется конвертация: найдено ${duplicateGroups.length} групп дублирующихся значений, что составляет ${Math.round((duplicatesCount / uniqueValuesCount) * 100)}% от всех значений`
		} else if (uniqueValuesCount <= 20) {
			isRecommended = true
			reason = `Рекомендуется конвертация: умеренное количество уникальных значений (${uniqueValuesCount}) подходит для SELECT поля`
		} else {
			reason = `Конвертация возможна, но требует внимательного анализа. Уникальных значений: ${uniqueValuesCount}`
		}

		return {
			isRecommended,
			reason,
			duplicateGroups
		}
	}
}
