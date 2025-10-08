import { BadRequestException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

import {
	BulkCreateContactsDto,
	ContactDataDto,
	ContactFieldDto,
	ContactsBulkOperationResponseDto
} from '../dtos'

@Injectable()
export class BulkCreateContactsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		data: BulkCreateContactsDto
	): Promise<ContactsBulkOperationResponseDto> {
		const { contacts, createNewFields, groupId, createNewGroup } = data

		if (groupId && createNewGroup) {
			throw new BadRequestException(
				'Нельзя одновременно указывать существующую и новую группу.'
			)
		}

		// 1. Предварительная валидация, нормализация и разбор на create/restore/duplicates
		const normalized = contacts.map(c => ({
			email: c.email.toLowerCase().trim(),
			fields: c.fields
		}))
		const incomingEmails = new Set<string>()
		const errors: string[] = []
		const toCreate: ContactDataDto[] = []
		const toRestore: { contactId: string; data: ContactDataDto }[] = []

		const existing = await this.prisma.contact.findMany({
			where: { userId },
			select: { id: true, email: true, isDeleted: true }
		})
		const emailToContact = new Map(existing.map(c => [c.email, c]))

		for (const c of normalized) {
			const email = c.email
			if (!email) {
				errors.push('Пустой email в строке импорта')
				continue
			}
			if (incomingEmails.has(email)) {
				errors.push(
					`Контакт с email '${email}' уже присутствует в файле (дубликат).`
				)
				continue
			}
			incomingEmails.add(email)

			const found = emailToContact.get(email)
			if (!found) {
				toCreate.push({ email, fields: c.fields })
				continue
			}
			if (found.isDeleted) {
				toRestore.push({
					contactId: found.id,
					data: { email, fields: c.fields }
				})
			} else {
				errors.push(`Контакт с email '${email}' уже существует.`)
			}
		}

		if (toCreate.length === 0 && toRestore.length === 0) {
			return {
				success: false,
				processed: 0,
				failed: contacts.length,
				errors
			}
		}

		// 2. Обработка полей
		const fieldDefMap = new Map(
			(
				await this.prisma.userContactFieldDefinition.findMany({
					where: { userId, isDeleted: false }
				})
			).map(def => [def.key, def])
		)

		const allIncomingFields = [...toCreate, ...toRestore.map(r => r.data)]
			.flatMap(c => c.fields || [])
			.filter(field => field.fieldKey?.trim())
		const incomingFieldMap = new Map<string, ContactFieldDto>()
		for (const field of allIncomingFields) {
			if (!incomingFieldMap.has(field.fieldKey)) {
				incomingFieldMap.set(field.fieldKey, field)
			}
		}

		const newFieldKeys = [...incomingFieldMap.keys()].filter(
			key => !fieldDefMap.has(key)
		)

		if (newFieldKeys.length > 0) {
			if (createNewFields) {
				const lastField =
					await this.prisma.userContactFieldDefinition.findFirst({
						where: { userId },
						orderBy: { sortOrder: 'desc' },
						select: { sortOrder: true }
					})
				const currentSortOrder = (lastField?.sortOrder ?? -1) + 1

				const createdFields =
					await this.prisma.userContactFieldDefinition.createManyAndReturn(
						{
							data: newFieldKeys.map((key, index) => {
								const field = incomingFieldMap.get(key)!
								return {
									userId,
									key,
									name: field.fieldName || key,
									fieldType: ContactFieldType.TEXT,
									sortOrder: currentSortOrder + index
								}
							})
						}
					)
				createdFields.forEach(field =>
					fieldDefMap.set(field.key, field)
				)
			} else {
				errors.push(
					`Следующие поля не существуют и не будут созданы: ${newFieldKeys.join(
						', '
					)}.`
				)
			}
		}

		// 3. Транзакция: создание новых и восстановление удалённых
		let processedCount = 0
		await this.prisma.$transaction(async tx => {
			let targetGroupId: string | undefined = groupId

			if (createNewGroup) {
				const newGroup = await tx.contactGroup.create({
					data: {
						userId,
						name: createNewGroup.name,
						description: createNewGroup.description,
						color: createNewGroup.color
					}
				})
				targetGroupId = newGroup.id
			}

			// Восстановление и обновление
			await Promise.all(
				toRestore.map(async r => {
					await tx.contact.update({
						where: { id: r.contactId },
						data: {
							isDeleted: false,
							status: 'ACTIVE',
							email: r.data.email
						}
					})

					const emailFieldDef = fieldDefMap.get('email')
					if (emailFieldDef) {
						const existingEmailField =
							await tx.contactField.findFirst({
								where: {
									contactId: r.contactId,
									fieldDefinitionId: emailFieldDef.id
								},
								select: { id: true }
							})
						if (existingEmailField) {
							await tx.contactField.update({
								where: { id: existingEmailField.id },
								data: { value: r.data.email }
							})
						} else {
							await tx.contactField.create({
								data: {
									contactId: r.contactId,
									fieldDefinitionId: emailFieldDef.id,
									value: r.data.email
								}
							})
						}
					}

					if (targetGroupId) {
						await tx.contactGroupMember.createMany({
							data: [
								{
									contactId: r.contactId,
									groupId: targetGroupId
								}
							],
							skipDuplicates: true
						})
					}

					if (r.data.fields) {
						const rawFields = r.data.fields
							.filter(field => field.fieldKey?.trim())
							.map(field => {
								const definition = fieldDefMap.get(
									field.fieldKey
								)
								if (definition && definition.key !== 'email') {
									return {
										fieldDefinitionId: definition.id,
										value: field.value
									}
								}
								return null
							})
							.filter(Boolean) as Array<{
							fieldDefinitionId: string
							value: string
						}>

						const uniqueMap = new Map<
							string,
							{ fieldDefinitionId: string; value: string }
						>()
						for (const item of rawFields)
							uniqueMap.set(item.fieldDefinitionId, item)
						const fieldsToUpsert = Array.from(uniqueMap.values())

						for (const f of fieldsToUpsert) {
							const existingField =
								await tx.contactField.findFirst({
									where: {
										contactId: r.contactId,
										fieldDefinitionId: f.fieldDefinitionId
									},
									select: { id: true }
								})
							if (existingField) {
								await tx.contactField.update({
									where: { id: existingField.id },
									data: { value: f.value }
								})
							} else {
								await tx.contactField.create({
									data: {
										contactId: r.contactId,
										fieldDefinitionId: f.fieldDefinitionId,
										value: f.value
									}
								})
							}
						}
					}
				})
			)

			// Создание новых
			await Promise.all(
				toCreate.map(async contactData => {
					const newContact = await tx.contact.create({
						data: {
							userId,
							email: contactData.email
						}
					})

					const emailFieldDef = fieldDefMap.get('email')
					if (emailFieldDef) {
						await tx.contactField.create({
							data: {
								contactId: newContact.id,
								fieldDefinitionId: emailFieldDef.id,
								value: newContact.email
							}
						})
					}

					if (targetGroupId) {
						await tx.contactGroupMember.create({
							data: {
								contactId: newContact.id,
								groupId: targetGroupId
							}
						})
					}

					if (contactData.fields) {
						const rawFields = contactData.fields
							.filter(field => field.fieldKey?.trim())
							.map(field => {
								const definition = fieldDefMap.get(
									field.fieldKey
								)
								if (definition && definition.key !== 'email') {
									return {
										contactId: newContact.id,
										fieldDefinitionId: definition.id,
										value: field.value
									}
								}
								return null
							})
							.filter(Boolean) as Array<{
							contactId: string
							fieldDefinitionId: string
							value: string
						}>

						const uniqueMap = new Map<
							string,
							{
								contactId: string
								fieldDefinitionId: string
								value: string
							}
						>()
						for (const item of rawFields)
							uniqueMap.set(item.fieldDefinitionId, item)
						const fieldsToCreate = Array.from(uniqueMap.values())

						if (fieldsToCreate.length > 0) {
							await tx.contactField.createMany({
								data: fieldsToCreate,
								skipDuplicates: true
							})
						}
					}
				})
			)

			processedCount = toCreate.length + toRestore.length
		})

		return {
			success: errors.length === 0,
			processed: processedCount,
			failed: contacts.length - processedCount,
			errors
		}
	}
}
