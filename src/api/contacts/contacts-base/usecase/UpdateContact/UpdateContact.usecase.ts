import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import {
	ContactResponseDto,
	UpdateContactDto,
	UpdateContactResponseDto
} from '../../dtos'

@Injectable()
export class UpdateContactUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		contactId: string,
		data: UpdateContactDto
	): Promise<UpdateContactResponseDto> {
		const existingContact = await this.prisma.contact.findFirst({
			where: {
				id: contactId,
				userId,
				isDeleted: false
			}
		})

		if (!existingContact) {
			throw new NotFoundException('Контакт не найден')
		}

		if (data.email && data.email !== existingContact.email) {
			const trimmedEmail = data.email.toLowerCase().trim()
			const emailConflict = await this.prisma.contact.findFirst({
				where: {
					userId,
					email: trimmedEmail,
					isDeleted: false,
					id: { not: contactId }
				}
			})

			if (emailConflict) {
				throw new ConflictException(
					'Активный контакт с таким email уже существует'
				)
			}
		}

		await this.prisma.$transaction(async tx => {
			const updatePayload: Partial<{ email: string; status: any }> = {}
			if (data.email) {
				updatePayload.email = data.email.toLowerCase().trim()
			}
			if (data.status) {
				updatePayload.status = data.status
			}

			if (Object.keys(updatePayload).length > 0) {
				await tx.contact.update({
					where: { id: contactId },
					data: updatePayload
				})
			}

			// 2. Синхронизация системного поля email, если основной email был изменен
			if (data.email && data.email !== existingContact.email) {
				const emailFieldDef =
					await tx.userContactFieldDefinition.findUnique({
						where: { userId_key: { userId, key: 'email' } }
					})

				if (emailFieldDef) {
					await tx.contactField.upsert({
						where: {
							contactId_fieldDefinitionId: {
								contactId: contactId,
								fieldDefinitionId: emailFieldDef.id
							}
						},
						update: { value: data.email.toLowerCase().trim() },
						create: {
							contactId: contactId,
							fieldDefinitionId: emailFieldDef.id,
							value: data.email.toLowerCase().trim()
						}
					})
				}
			}

			if (data.fields) {
				const fieldsToUpdate = data.fields.filter(
					f => f.fieldKey !== 'email'
				)
				if (fieldsToUpdate.length > 0) {
					const fieldDefinitions =
						await tx.userContactFieldDefinition.findMany({
							where: {
								userId,
								key: { in: fieldsToUpdate.map(f => f.fieldKey) }
							}
						})

					const fieldDefMap = new Map(
						fieldDefinitions.map(def => [def.key, def.id])
					)

					for (const fieldData of fieldsToUpdate) {
						const fieldDefinitionId = fieldDefMap.get(
							fieldData.fieldKey
						)
						if (fieldDefinitionId) {
							await tx.contactField.upsert({
								where: {
									contactId_fieldDefinitionId: {
										contactId: contactId,
										fieldDefinitionId: fieldDefinitionId
									}
								},
								update: { value: fieldData.value },
								create: {
									contactId: contactId,
									fieldDefinitionId: fieldDefinitionId,
									value: fieldData.value
								}
							})
						}
					}
				}
			}

			// 4. Обновление групп
			if (data.groupIds) {
				await tx.contactGroupMember.deleteMany({
					where: { contactId: contactId }
				})

				if (data.groupIds.length > 0) {
					const existingGroups = await tx.contactGroup.findMany({
						where: {
							id: { in: data.groupIds },
							userId: userId
						},
						select: { id: true }
					})

					const membersToCreate = existingGroups.map(group => ({
						contactId: contactId,
						groupId: group.id
					}))

					if (membersToCreate.length > 0) {
						await tx.contactGroupMember.createMany({
							data: membersToCreate
						})
					}
				}
			}
		})

		const updatedContact = await this.prisma.contact.findUnique({
			where: { id: contactId },
			include: {
				contactFields: {
					include: { fieldDefinition: true },
					orderBy: { fieldDefinition: { sortOrder: 'asc' } }
				},
				contactGroups: {
					include: { group: true }
				}
			}
		})

		if (!updatedContact) {
			throw new Error('Не удалось получить обновленный контакт.')
		}

		const responseContact: ContactResponseDto = {
			id: updatedContact.id,
			email: updatedContact.email,
			status: updatedContact.status,
			engagementScore: updatedContact.engagementScore,
			lastActivityAt: updatedContact.lastActivityAt,
			createdAt: updatedContact.createdAt,
			updatedAt: updatedContact.updatedAt,
			fields: updatedContact.contactFields.map(cf => ({
				fieldKey: cf.fieldDefinition.key,
				fieldName: cf.fieldDefinition.name,
				fieldType: cf.fieldDefinition.fieldType,
				value: cf.value
			})),
			groups: updatedContact.contactGroups.map(cg => ({
				id: cg.group.id,
				name: cg.group.name,
				color: cg.group.color
			}))
		}

		return {
			success: true,
			message: 'Контакт успешно обновлен',
			contact: responseContact
		}
	}
}
