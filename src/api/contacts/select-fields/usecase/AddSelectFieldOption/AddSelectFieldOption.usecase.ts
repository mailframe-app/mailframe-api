import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

export interface AddSelectFieldOptionRequest {
	userId: string
	fieldKey: string
	newOption: {
		value: string
		label: string
	}
}

export interface AddSelectFieldOptionResponse {
	success: boolean
	message: string
	fieldId: string
	fieldKey: string
	addedOption: {
		value: string
		label: string
	}
	totalOptions: number
	updatedMetadata: any
}

@Injectable()
export class AddSelectFieldOptionUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		request: AddSelectFieldOptionRequest
	): Promise<AddSelectFieldOptionResponse> {
		const { userId, fieldKey, newOption } = request

		// Проверяем, что поле существует и является SELECT полем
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

		if (field.fieldType !== ContactFieldType.SELECT) {
			throw new BadRequestException(
				`Поле '${fieldKey}' не является SELECT полем. Текущий тип: ${field.fieldType}`
			)
		}

		// Валидируем новую опцию
		this.validateNewOption(newOption)

		const currentMetadata = field.fieldMetadata as any
		const currentOptions = currentMetadata?.options || []

		// Проверяем на дублирование
		const existingValueOption = currentOptions.find(
			(opt: any) => opt.value === newOption.value
		)
		if (existingValueOption) {
			throw new BadRequestException(
				`Опция с value '${newOption.value}' уже существует`
			)
		}

		const existingLabelOption = currentOptions.find(
			(opt: any) => opt.label === newOption.label
		)
		if (existingLabelOption) {
			throw new BadRequestException(
				`Опция с label '${newOption.label}' уже существует`
			)
		}

		// Добавляем новую опцию
		const updatedOptions = [...currentOptions, newOption]
		const updatedMetadata = {
			...currentMetadata,
			options: updatedOptions
		}

		// Обновляем поле в базе данных
		const updatedField =
			await this.prisma.userContactFieldDefinition.update({
				where: { id: field.id },
				data: {
					fieldMetadata: updatedMetadata
				}
			})

		return {
			success: true,
			message: `Опция '${newOption.label}' успешно добавлена в поле '${field.name}'`,
			fieldId: field.id,
			fieldKey: field.key,
			addedOption: newOption,
			totalOptions: updatedOptions.length,
			updatedMetadata: updatedField.fieldMetadata
		}
	}

	private validateNewOption(option: { value: string; label: string }): void {
		if (
			!option.value ||
			typeof option.value !== 'string' ||
			option.value.trim() === ''
		) {
			throw new BadRequestException(
				'value опции обязательно и должно быть непустой строкой'
			)
		}

		if (
			!option.label ||
			typeof option.label !== 'string' ||
			option.label.trim() === ''
		) {
			throw new BadRequestException(
				'label опции обязательно и должно быть непустой строкой'
			)
		}

		// Валидация формата value (только латинские буквы, цифры, подчеркивания, дефисы)
		const valueRegex = /^[a-zA-Z0-9_-]+$/
		if (!valueRegex.test(option.value)) {
			throw new BadRequestException(
				'value опции может содержать только латинские буквы, цифры, подчеркивания и дефисы'
			)
		}

		// Проверяем длину
		if (option.value.length > 50) {
			throw new BadRequestException(
				'value опции не может быть длиннее 50 символов'
			)
		}

		if (option.label.length > 100) {
			throw new BadRequestException(
				'label опции не может быть длиннее 100 символов'
			)
		}
	}

	/**
	 * Вспомогательный метод для добавления опции из строки
	 * Автоматически генерирует value из label
	 */
	async addOptionFromLabel(
		userId: string,
		fieldKey: string,
		label: string
	): Promise<AddSelectFieldOptionResponse> {
		const value = this.generateValueFromLabel(label)

		return this.execute({
			userId,
			fieldKey,
			newOption: { value, label }
		})
	}

	private generateValueFromLabel(label: string): string {
		return label
			.toLowerCase()
			.trim()
			.replace(/[^\w\s]/g, '')
			.replace(/\s+/g, '_')
			.substring(0, 50)
	}
}
