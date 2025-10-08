import { BadRequestException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

export interface SelectFieldValidationError {
	fieldKey: string
	fieldName: string
	invalidValue: string | string[]
	availableOptions: string[]
	errorMessage: string
	severity: 'error' | 'warning'
}

export interface ValidateSelectFieldValueRequest {
	userId: string
	fieldsToValidate: Record<string, any>
	strictMode?: boolean
}

export interface ValidateSelectFieldValueResponse {
	isValid: boolean
	errors: SelectFieldValidationError[]
	warnings: SelectFieldValidationError[]
	canProceed: boolean
}

@Injectable()
export class ValidateSelectFieldValueUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		request: ValidateSelectFieldValueRequest
	): Promise<ValidateSelectFieldValueResponse> {
		const { userId, fieldsToValidate, strictMode = false } = request
		const errors: SelectFieldValidationError[] = []
		const warnings: SelectFieldValidationError[] = []

		// Получаем все SELECT поля пользователя
		const selectFields =
			await this.prisma.userContactFieldDefinition.findMany({
				where: {
					userId: userId,
					fieldType: ContactFieldType.SELECT,
					isDeleted: false
				},
				select: {
					key: true,
					name: true,
					fieldMetadata: true
				}
			})

		// Создаем карту SELECT полей для быстрого поиска
		const selectFieldsMap = new Map(
			selectFields.map(field => [field.key, field])
		)

		// Проверяем каждое поле из запроса
		for (const [fieldKey, fieldValue] of Object.entries(fieldsToValidate)) {
			const selectField = selectFieldsMap.get(fieldKey)

			// Пропускаем поля, которые не являются SELECT
			if (!selectField) {
				continue
			}

			// Пропускаем пустые значения (они валидны)
			if (
				fieldValue === null ||
				fieldValue === undefined ||
				fieldValue === ''
			) {
				continue
			}

			const fieldMetadata = selectField.fieldMetadata as any
			const options = fieldMetadata?.options || []
			const allowMultiple = fieldMetadata?.allowMultiple === true
			const allowCustomValues = fieldMetadata?.allowCustomValues === true

			// Получаем список допустимых значений
			const availableValues = options.map((option: any) => option.value)

			// Валидируем значение
			const validationResult = this.validateFieldValue(
				fieldKey,
				selectField.name,
				fieldValue,
				availableValues,
				allowMultiple,
				allowCustomValues,
				strictMode
			)

			if (validationResult) {
				if (validationResult.severity === 'error') {
					errors.push(validationResult)
				} else {
					warnings.push(validationResult)
				}
			}
		}

		return {
			isValid: errors.length === 0,
			errors,
			warnings,
			canProceed: errors.length === 0
		}
	}

	private validateFieldValue(
		fieldKey: string,
		fieldName: string,
		fieldValue: any,
		availableValues: string[],
		allowMultiple: boolean,
		allowCustomValues: boolean,
		strictMode: boolean
	): SelectFieldValidationError | null {
		if (allowMultiple) {
			// Для множественного выбора значение должно быть массивом
			if (!Array.isArray(fieldValue)) {
				return {
					fieldKey,
					fieldName,
					invalidValue: fieldValue,
					availableOptions: availableValues,
					errorMessage: `Поле '${fieldName}' поддерживает множественный выбор и должно быть массивом`,
					severity: 'error'
				}
			}

			// Проверяем каждое значение в массиве
			const invalidValues = fieldValue.filter(
				value => !availableValues.includes(value)
			)

			if (invalidValues.length > 0) {
				const severity =
					allowCustomValues && !strictMode ? 'warning' : 'error'
				const action =
					severity === 'warning'
						? 'будут сохранены как есть'
						: 'должны быть исправлены'

				return {
					fieldKey,
					fieldName,
					invalidValue: invalidValues,
					availableOptions: availableValues,
					errorMessage: `Поле '${fieldName}': значения [${invalidValues.join(', ')}] не найдены в списке опций и ${action}. Доступные опции: ${availableValues.join(', ')}`,
					severity
				}
			}
		} else {
			// Для одиночного выбора
			if (Array.isArray(fieldValue)) {
				return {
					fieldKey,
					fieldName,
					invalidValue: fieldValue,
					availableOptions: availableValues,
					errorMessage: `Поле '${fieldName}' не поддерживает множественный выбор. Передайте одно значение вместо массива`,
					severity: 'error'
				}
			}

			if (!availableValues.includes(fieldValue)) {
				const severity =
					allowCustomValues && !strictMode ? 'warning' : 'error'
				const action =
					severity === 'warning'
						? 'будет сохранено как есть'
						: 'должно быть исправлено'

				return {
					fieldKey,
					fieldName,
					invalidValue: fieldValue,
					availableOptions: availableValues,
					errorMessage: `Поле '${fieldName}': значение '${fieldValue}' не найдено в списке опций и ${action}. Доступные значения: ${availableValues.join(', ')}`,
					severity
				}
			}
		}

		return null
	}

	/**
	 * Вспомогательный метод для быстрой валидации одного поля
	 */
	async validateSingleField(
		userId: string,
		fieldKey: string,
		fieldValue: any,
		strictMode: boolean = false
	): Promise<ValidateSelectFieldValueResponse> {
		return this.execute({
			userId,
			fieldsToValidate: { [fieldKey]: fieldValue },
			strictMode
		})
	}

	/**
	 * Метод для интеграции с другими UseCase
	 * Выбрасывает BadRequestException только при критических ошибках
	 */
	async validateAndThrow(
		request: ValidateSelectFieldValueRequest
	): Promise<SelectFieldValidationError[]> {
		const result = await this.execute(request)

		if (!result.canProceed) {
			const errorMessages = result.errors.map(error => error.errorMessage)
			throw new BadRequestException(errorMessages)
		}

		// Возвращаем предупреждения для логирования
		return result.warnings
	}
}
