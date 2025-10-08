import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType, Prisma } from '@/generated/client'

interface DefaultField {
	name: string
	key: string
	fieldType: ContactFieldType
	isRequired: boolean
	isSystem: boolean
	sortOrder: number
	fieldMetadata?: any
}

@Injectable()
export class InitializeUserContactFieldsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string) {
		const existingFields =
			await this.prisma.userContactFieldDefinition.findMany({
				where: { userId, isDeleted: false }
			})

		const existingByKey = new Map(existingFields.map(f => [f.key, f]))

		const isFirstInitialization = existingFields.length === 0

		const defaultFields: DefaultField[] = [
			{
				name: 'Email',
				key: 'email',
				fieldType: ContactFieldType.EMAIL,
				isRequired: true,
				isSystem: true,
				sortOrder: 0,
				fieldMetadata: { disableSuggestions: true }
			},
			{
				name: 'ФИО',
				key: 'fullName',
				fieldType: ContactFieldType.TEXT,
				isRequired: false,
				isSystem: true,
				sortOrder: 1,
				fieldMetadata: { disableSuggestions: true }
			},
			{
				name: 'Отдел',
				key: 'department',
				fieldType: ContactFieldType.TEXT,
				isRequired: false,
				isSystem: false,
				sortOrder: 2
			},
			{
				name: 'Город',
				key: 'city',
				fieldType: ContactFieldType.TEXT,
				isRequired: false,
				isSystem: false,
				sortOrder: 3
			},
			{
				name: 'Примечание',
				key: 'notes',
				fieldType: ContactFieldType.TEXTAREA,
				isRequired: false,
				isSystem: false,
				sortOrder: 4,
				fieldMetadata: { disableSuggestions: true }
			}
		]

		// Сборка операций Prisma (создание/обновление)
		const writes: Prisma.PrismaPromise<any>[] = []
		let createdCount = 0

		for (const field of defaultFields) {
			const existing = existingByKey.get(field.key)
			if (!existing) {
				// Создаём или восстанавливаем поле, если это системное поле
				// или если это первый запуск инициализации (новый пользователь)
				if (!(field.isSystem || isFirstInitialization)) {
					continue
				}
				writes.push(
					this.prisma.userContactFieldDefinition.upsert({
						where: { userId_key: { userId, key: field.key } },
						update: {
							// Восстановление и приведение к дефолтным системным значениям
							name: field.name,
							fieldType: field.fieldType,
							isRequired: field.isRequired,
							isSystem: field.isSystem,
							sortOrder: field.sortOrder,
							isVisible: true,
							columnWidth:
								field.fieldType === ContactFieldType.TEXTAREA
									? 200
									: 150,
							isResizable: true,
							isSortable: true,
							fieldMetadata: field.fieldMetadata || null,
							isDeleted: false,
							deletedAt: null
						},
						create: {
							userId,
							name: field.name,
							key: field.key,
							fieldType: field.fieldType,
							isRequired: field.isRequired,
							isSystem: field.isSystem,
							sortOrder: field.sortOrder,
							isVisible: true,
							columnWidth:
								field.fieldType === ContactFieldType.TEXTAREA
									? 200
									: 150,
							isResizable: true,
							isSortable: true,
							fieldMetadata: field.fieldMetadata || null
						}
					})
				)
				createdCount += 1
				continue
			}

			if (field.key === 'email') {
				const updateData: Partial<{
					isSystem: boolean
					isRequired: boolean
					fieldType: ContactFieldType
				}> = {}
				if (!existing.isSystem) updateData.isSystem = true
				if (!existing.isRequired) updateData.isRequired = true
				if (existing.fieldType !== ContactFieldType.EMAIL)
					updateData.fieldType = ContactFieldType.EMAIL

				if (Object.keys(updateData).length > 0) {
					writes.push(
						this.prisma.userContactFieldDefinition.update({
							where: { id: existing.id },
							data: updateData
						})
					)
				}
			}
		}

		if (writes.length > 0) {
			await this.prisma.$transaction(writes)
		}

		const emailFieldDef =
			await this.prisma.userContactFieldDefinition.findUnique({
				where: { userId_key: { userId, key: 'email' } }
			})

		if (emailFieldDef) {
			const contacts = await this.prisma.contact.findMany({
				where: { userId, isDeleted: false },
				select: { id: true, email: true }
			})

			if (contacts.length > 0) {
				const existingEmailFields =
					await this.prisma.contactField.findMany({
						where: {
							fieldDefinitionId: emailFieldDef.id,
							contactId: { in: contacts.map(c => c.id) }
						},
						select: { contactId: true }
					})

				const existingSet = new Set(
					existingEmailFields.map(f => f.contactId)
				)
				const dataToCreate = contacts
					.filter(c => !existingSet.has(c.id))
					.map(c => ({
						contactId: c.id,
						fieldDefinitionId: emailFieldDef.id,
						value: c.email.toLowerCase().trim()
					}))

				if (dataToCreate.length > 0) {
					await this.prisma.contactField.createMany({
						data: dataToCreate,
						skipDuplicates: true
					})
				}
			}
		}

		const totalFields = await this.prisma.userContactFieldDefinition.count({
			where: { userId, isDeleted: false }
		})

		return {
			success: true,
			message: 'Системные поля проверены и синхронизированы',
			fieldsCount: totalFields
		}
	}
}
