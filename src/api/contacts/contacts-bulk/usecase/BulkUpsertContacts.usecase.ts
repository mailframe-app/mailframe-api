import { BadRequestException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactFieldType } from '@/generated/client'

import {
	BulkCreateContactsDto,
	ContactDataDto
} from '../dtos/bulk-create-contacts.dto'

type UpdateStrategy = 'insert' | 'update_mapped' | 'replace_mapped'

type FieldMappingInfo = {
	createNewField?: {
		key: string
		name: string
		fieldType: ContactFieldType
	}
}

type UpsertOptions = BulkCreateContactsDto & {
	updateStrategy?: UpdateStrategy
	restoreSoftDeleted?: boolean
	groupMode?: 'add' | 'replace'
	ignoreEmptyValues?: boolean
	valueMerge?: 'last_wins' | 'first_wins'
	mapping?: Record<string, FieldMappingInfo>
}

type UsecaseResult = {
	processed: number
	skipped: number
	failed: number
	total: number
	errors: { message: string; rowData: any }[]
}

@Injectable()
export class BulkUpsertContactsUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, data: UpsertOptions): Promise<UsecaseResult> {
		const {
			contacts,
			createNewFields = false,
			groupId,
			createNewGroup,
			updateStrategy = 'insert',
			restoreSoftDeleted = false,
			groupMode = 'add',
			ignoreEmptyValues = true,
			valueMerge = 'last_wins',
			mapping = {}
		} = data

		if (groupId && createNewGroup) {
			throw new BadRequestException(
				'Нельзя одновременно указывать существующую и новую группу.'
			)
		}

		// Предзагрузка существующих контактов по email
		const existingContacts = await this.prisma.contact.findMany({
			where: { userId },
			select: { id: true, email: true, isDeleted: true }
		})
		const emailToContact = new Map(
			existingContacts.map(c => [c.email.toLowerCase(), c])
		)

		// --- BEGIN COMPLEX FIELD LOGIC ---

		// 1. Загружаем ВСЕ поля пользователя, включая удаленные
		let allFieldDefs = await this.prisma.userContactFieldDefinition.findMany({
			where: { userId }
		})

		// 2. Собираем информацию о полях из входящего маппинга
		const incomingFieldDefs = new Map<
			string,
			{ name: string; fieldType: ContactFieldType }
		>()
		if (mapping) {
			for (const header in mapping) {
				const mapItem = mapping[header]
				if (mapItem?.createNewField) {
					incomingFieldDefs.set(mapItem.createNewField.key, {
						name: mapItem.createNewField.name,
						fieldType: mapItem.createNewField.fieldType
					})
				}
			}
		}

		// 3. Восстанавливаем и ОБНОВЛЯЕМ мягко удаленные поля, если они есть в импорте
		const fieldsToRestoreAndUpdate = allFieldDefs.filter(
			d => d.isDeleted && incomingFieldDefs.has(d.key)
		)

		if (fieldsToRestoreAndUpdate.length > 0) {
			const updates = fieldsToRestoreAndUpdate.map(field => {
				const importDef = incomingFieldDefs.get(field.key)!
				return this.prisma.userContactFieldDefinition.update({
					where: { id: field.id },
					data: {
						isDeleted: false,
						name: importDef.name,
						fieldType: importDef.fieldType
					}
				})
			})
			await this.prisma.$transaction(updates)

			// Перезагружаем определения полей, чтобы иметь актуальные данные
			allFieldDefs = await this.prisma.userContactFieldDefinition.findMany({
				where: { userId }
			})
		}
		const fieldDefByKey = new Map(allFieldDefs.map(d => [d.key, d]))

		// --- END COMPLEX FIELD LOGIC ---

		// Создание новой группы при необходимости
		let targetGroupId = groupId
		if (!targetGroupId && createNewGroup) {
			const newGroup = await this.prisma.contactGroup.create({
				data: {
					userId,
					name: createNewGroup.name,
					description: createNewGroup.description
				}
			})
			targetGroupId = newGroup.id
		}

		// Новые ключи полей из входных данных
		const incomingKeys = new Set(
			contacts.flatMap(c => c.fields?.map(f => f.fieldKey) || [])
		)
		const newKeys = [...incomingKeys].filter(
			k => k && !fieldDefByKey.has(k)
		)
		if (newKeys.length > 0 && createNewFields) {
			const last = await this.prisma.userContactFieldDefinition.findFirst(
				{
					where: { userId },
					orderBy: { sortOrder: 'desc' },
					select: { sortOrder: true }
				}
			)
			const baseOrder = (last?.sortOrder ?? -1) + 1
			const created =
				await this.prisma.userContactFieldDefinition.createManyAndReturn(
					{
						data: newKeys.map((key, idx) => {
							const def = incomingFieldDefs.get(key)
							return {
								userId,
								key,
								name: def?.name || key,
								fieldType: def?.fieldType || ContactFieldType.TEXT,
								sortOrder: baseOrder + idx
							}
						})
					}
				)
			created.forEach(fd => fieldDefByKey.set(fd.key, fd))
		}

		let processedCount = 0
		let skippedCount = 0
		const errors: { message: string; rowData: any }[] = []

		await this.prisma.$transaction(async tx => {
			for (const [, row] of contacts.entries()) {
				if (!row.email || row.email.trim() === '') {
					errors.push({ message: 'Empty email', rowData: row })
					continue
				}

				const email = row.email.toLowerCase().trim()
				const existing = emailToContact.get(email)

				if (existing && updateStrategy === 'insert') {
					skippedCount++
					continue
				}

				if (
					!existing &&
					!['insert', 'update_mapped', 'replace_mapped'].includes(
						updateStrategy
					)
				) {
					skippedCount++
					continue
				}

				// Создаем или получаем контакт
				const contact = await tx.contact.upsert({
					where: { userId_email: { userId, email } },
					create: { userId, email },
					update: {} // Просто получаем контакт, если он существует
				})
				let contactId = contact.id

				// Восстанавливаем, если удален
				if (existing?.isDeleted && restoreSoftDeleted) {
					const restored = await tx.contact.update({
						where: { id: contact.id },
						data: { isDeleted: false, deletedAt: null }
					})
					contactId = restored.id
				}

				// Работа с группами
				if (targetGroupId) {
					if (groupMode === 'replace') {
						await tx.contactGroupMember.deleteMany({
							where: { contactId }
						})
					}
					await tx.contactGroupMember.upsert({
						where: {
							contactId_groupId: {
								contactId,
								groupId: targetGroupId
							}
						},
						create: { contactId, groupId: targetGroupId },
						update: {}
					})
				}

				// Работа с кастомными полями
				if (row.fields?.length) {
					const items = this.prepareFieldItems(
						row,
						fieldDefByKey,
						contactId,
						{
							ignoreEmptyValues,
							valueMerge
						}
					)
					for (const item of items) {
						await tx.contactField.upsert({
							where: {
								contactId_fieldDefinitionId: {
									contactId,
									fieldDefinitionId: item.fieldDefinitionId
								}
							},
							create: item,
							update: { value: item.value }
						})
					}
				}

				processedCount += 1
			}
		})

		const result = {
			processed: processedCount,
			skipped: skippedCount,
			failed: errors.length,
			total: contacts.length,
			errors
		}

		return result
	}

	private prepareFieldItems(
		row: ContactDataDto,
		fieldDefByKey: Map<string, { id: string; key: string }>,
		contactId: string,
		opts: {
			ignoreEmptyValues: boolean
			valueMerge: 'last_wins' | 'first_wins'
		}
	): Array<{ contactId: string; fieldDefinitionId: string; value: string }> {
		const tempMap = new Map<
			string,
			{ contactId: string; fieldDefinitionId: string; value: string }
		>()
		for (const f of row.fields || []) {
			if (f.fieldKey === 'email') continue
			const def = fieldDefByKey.get(f.fieldKey)
			if (!def) continue
			const value = (f.value ?? '').toString()
			if (opts.ignoreEmptyValues && value.trim() === '') continue
			const item = { contactId, fieldDefinitionId: def.id, value }
			if (opts.valueMerge === 'first_wins') {
				if (!tempMap.has(def.id)) tempMap.set(def.id, item)
			} else {
				tempMap.set(def.id, item)
			}
		}
		return Array.from(tempMap.values())
	}
}
