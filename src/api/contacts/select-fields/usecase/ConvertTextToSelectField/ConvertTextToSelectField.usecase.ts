import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

export interface SelectOptionMapping {
	value: string
	label: string
	mergeValues: string[]
}

export interface ConvertTextToSelectFieldRequest {
	userId: string
	fieldKey: string
	selectOptions: SelectOptionMapping[]
	allowMultiple?: boolean
	unmappedValuesAction: 'keep' | 'clear' | 'error'
	defaultValueForUnmapped?: string
}

export interface ConvertTextToSelectFieldResponse {
	success: boolean
	message: string
	fieldId: string
	fieldKey: string
	convertedField: {
		id: string
		name: string
		key: string
		fieldType: ContactFieldType
		fieldMetadata: any
	}
	conversionStats: {
		totalContacts: number
		contactsUpdated: number
		valuesConverted: number
		unmappedValues: Array<{
			value: string
			count: number
			action: 'kept' | 'cleared' | 'defaulted'
		}>
	}
}

@Injectable()
export class ConvertTextToSelectFieldUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		request: ConvertTextToSelectFieldRequest
	): Promise<ConvertTextToSelectFieldResponse> {
		const {
			userId,
			fieldKey,
			selectOptions,
			allowMultiple = false,
			unmappedValuesAction,
			defaultValueForUnmapped
		} = request

		// Проверяем, что поле существует и является TEXT/TEXTAREA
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
				`Поле '${fieldKey}' имеет тип '${field.fieldType}'. Конвертация поддерживается только для TEXT и TEXTAREA полей`
			)
		}

		// Валидируем опции SELECT
		this.validateSelectOptions(selectOptions)

		// Создаем карту маппинга значений
		const valueMapping = this.createValueMapping(selectOptions)

		// Получаем все существующие значения поля
		const existingValues = await this.prisma.contactField.findMany({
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
				id: true,
				value: true,
				contactId: true
			}
		})

		// Анализируем и подготавливаем обновления
		const conversionPlan = this.planConversion(
			existingValues,
			valueMapping,
			unmappedValuesAction,
			defaultValueForUnmapped
		)

		// Выполняем конвертацию в транзакции
		const result = await this.prisma.$transaction(async tx => {
			// 1. Обновляем определение поля на SELECT
			const updatedField = await tx.userContactFieldDefinition.update({
				where: { id: field.id },
				data: {
					fieldType: ContactFieldType.SELECT,
					fieldMetadata: {
						options: selectOptions.map(opt => ({
							value: opt.value,
							label: opt.label
						})),
						allowMultiple: allowMultiple
					}
				}
			})

			// 2. Обновляем значения полей у контактов
			let contactsUpdated = 0
			let valuesConverted = 0

			for (const update of conversionPlan.updates) {
				if (update.action === 'update') {
					await tx.contactField.update({
						where: { id: update.fieldId },
						data: { value: update.newValue }
					})
					valuesConverted++
				} else if (update.action === 'clear') {
					await tx.contactField.delete({
						where: { id: update.fieldId }
					})
				}
				contactsUpdated++
			}

			return {
				updatedField,
				contactsUpdated,
				valuesConverted
			}
		})

		return {
			success: true,
			message: `Поле '${field.name}' успешно конвертировано в SELECT. Обновлено ${result.contactsUpdated} контактов`,
			fieldId: field.id,
			fieldKey: field.key,
			convertedField: {
				id: result.updatedField.id,
				name: result.updatedField.name,
				key: result.updatedField.key,
				fieldType: result.updatedField.fieldType,
				fieldMetadata: result.updatedField.fieldMetadata
			},
			conversionStats: {
				totalContacts: existingValues.length,
				contactsUpdated: result.contactsUpdated,
				valuesConverted: result.valuesConverted,
				unmappedValues: conversionPlan.unmappedValues
			}
		}
	}

	private validateSelectOptions(selectOptions: SelectOptionMapping[]): void {
		if (!selectOptions || selectOptions.length === 0) {
			throw new BadRequestException(
				'Необходимо указать хотя бы одну опцию для SELECT поля'
			)
		}

		const values = new Set<string>()
		const labels = new Set<string>()

		for (const option of selectOptions) {
			if (!option.value || !option.label) {
				throw new BadRequestException(
					'Каждая опция должна содержать value и label'
				)
			}

			if (values.has(option.value)) {
				throw new BadRequestException(
					`Дублирующееся значение value: '${option.value}'`
				)
			}

			if (labels.has(option.label)) {
				throw new BadRequestException(
					`Дублирующийся label: '${option.label}'`
				)
			}

			values.add(option.value)
			labels.add(option.label)

			if (!option.mergeValues || option.mergeValues.length === 0) {
				throw new BadRequestException(
					`Опция '${option.value}' должна содержать массив mergeValues`
				)
			}
		}
	}

	private createValueMapping(
		selectOptions: SelectOptionMapping[]
	): Map<string, string> {
		const mapping = new Map<string, string>()

		for (const option of selectOptions) {
			for (const originalValue of option.mergeValues) {
				mapping.set(originalValue, option.value)
			}
		}

		return mapping
	}

	private planConversion(
		existingValues: Array<{ id: string; value: string; contactId: string }>,
		valueMapping: Map<string, string>,
		unmappedValuesAction: 'keep' | 'clear' | 'error',
		defaultValueForUnmapped?: string
	) {
		const updates: Array<{
			fieldId: string
			contactId: string
			action: 'update' | 'clear'
			oldValue: string
			newValue?: string
		}> = []

		const unmappedValues: Array<{
			value: string
			count: number
			action: 'kept' | 'cleared' | 'defaulted'
		}> = []

		const unmappedCounts = new Map<string, number>()

		for (const fieldValue of existingValues) {
			const oldValue = fieldValue.value
			const mappedValue = valueMapping.get(oldValue)

			if (mappedValue) {
				// Значение найдено в маппинге
				updates.push({
					fieldId: fieldValue.id,
					contactId: fieldValue.contactId,
					action: 'update',
					oldValue,
					newValue: mappedValue
				})
			} else {
				// Значение не найдено в маппинге
				unmappedCounts.set(
					oldValue,
					(unmappedCounts.get(oldValue) || 0) + 1
				)

				if (unmappedValuesAction === 'error') {
					throw new BadRequestException(
						`Найдены немаппированные значения: '${oldValue}'. Добавьте их в selectOptions или измените unmappedValuesAction`
					)
				} else if (unmappedValuesAction === 'clear') {
					updates.push({
						fieldId: fieldValue.id,
						contactId: fieldValue.contactId,
						action: 'clear',
						oldValue
					})
				} else if (unmappedValuesAction === 'keep') {
					const newValue = defaultValueForUnmapped || oldValue
					updates.push({
						fieldId: fieldValue.id,
						contactId: fieldValue.contactId,
						action: 'update',
						oldValue,
						newValue
					})
				}
			}
		}

		// Формируем статистику по немаппированным значениям
		for (const [value, count] of unmappedCounts.entries()) {
			let action: 'kept' | 'cleared' | 'defaulted'

			if (unmappedValuesAction === 'clear') {
				action = 'cleared'
			} else if (
				unmappedValuesAction === 'keep' &&
				defaultValueForUnmapped
			) {
				action = 'defaulted'
			} else {
				action = 'kept'
			}

			unmappedValues.push({ value, count, action })
		}

		return { updates, unmappedValues }
	}
}
