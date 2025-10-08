import {
	BadRequestException,
	ConflictException,
	Injectable
} from '@nestjs/common'
import validate from 'deep-email-validator'

import { PrismaService } from '@/core/prisma/prisma.service'

import { InitializeUserContactFieldsUsecase } from '../../../fields/usecase/InitializeUserContactFields/InitializeUserContactFields.usecase'
import {
	ContactResponseDto,
	CreateContactDto,
	CreateContactResponseDto
} from '../../dtos'

@Injectable()
export class CreateContactUsecase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly initializeFieldsUsecase: InitializeUserContactFieldsUsecase
	) {}

	async execute(
		userId: string,
		data: CreateContactDto
	): Promise<CreateContactResponseDto> {
		if (!data.email) {
			throw new BadRequestException('Email адрес обязателен')
		}

		const emailValidation = await validate({
			email: data.email,
			validateSMTP: false
		})
		if (!emailValidation.valid) {
			const reason = emailValidation.reason || 'Некорректный email адрес'
			throw new BadRequestException(`Некорректный email адрес: ${reason}`)
		}

		const trimmedEmail = data.email.toLowerCase().trim()
		const existingContact = await this.prisma.contact.findFirst({
			where: {
				userId,
				email: trimmedEmail
			}
		})

		if (existingContact) {
			if (!existingContact.isDeleted) {
				throw new ConflictException(
					'Активный контакт с таким email уже существует'
				)
			}

			// Контакт существует, но удален. Восстанавливаем его.
			const restoredContact = await this.prisma.contact.update({
				where: { id: existingContact.id },
				data: {
					isDeleted: false,
					deletedAt: null,
					status: data.status || 'ACTIVE'
				}
			})

			if (data.groupIds && data.groupIds.length > 0) {
				const groupMembersToCreate = data.groupIds.map(groupId => ({
					contactId: restoredContact.id,
					groupId: groupId
				}))

				await this.prisma.contactGroupMember.createMany({
					data: groupMembersToCreate,
					skipDuplicates: true
				})
			}

			const fullRestoredContact = await this.getFullContact(
				restoredContact.id
			)

			return {
				success: true,
				message: 'Контакт успешно восстановлен',
				contact: this.mapContactToResponse(fullRestoredContact)
			}
		}

		await this.initializeFieldsUsecase.execute(userId)

		const fieldDefinitions =
			await this.prisma.userContactFieldDefinition.findMany({
				where: { userId, isDeleted: false }
			})
		const fieldDefMap = new Map(fieldDefinitions.map(def => [def.key, def]))

		const newContactId = await this.prisma.$transaction(async tx => {
			const contact = await tx.contact.create({
				data: {
					email: trimmedEmail,
					userId,
					status: data.status
				}
			})

			const fieldsToCreate = []

			const emailFieldDef = fieldDefMap.get('email')
			if (emailFieldDef) {
				fieldsToCreate.push({
					contactId: contact.id,
					fieldDefinitionId: emailFieldDef.id,
					value: contact.email
				})
			}

			if (data.fields) {
				for (const field of data.fields) {
					const definition = fieldDefMap.get(field.fieldKey)
					if (
						definition &&
						field.value &&
						field.value.trim() !== ''
					) {
						fieldsToCreate.push({
							contactId: contact.id,
							fieldDefinitionId: definition.id,
							value: field.value.trim()
						})
					}
				}
			}

			if (fieldsToCreate.length > 0) {
				await tx.contactField.createMany({
					data: fieldsToCreate
				})
			}

			if (data.groupIds && data.groupIds.length > 0) {
				const groups = await tx.contactGroup.findMany({
					where: {
						id: { in: data.groupIds },
						userId
					},
					select: { id: true }
				})
				const existingGroupIds = groups.map(g => g.id)

				const groupMembersToCreate = existingGroupIds.map(groupId => ({
					contactId: contact.id,
					groupId: groupId
				}))

				if (groupMembersToCreate.length > 0) {
					await tx.contactGroupMember.createMany({
						data: groupMembersToCreate
					})
				}
			}

			return contact.id
		})

		const createdContact = await this.prisma.contact.findUnique({
			where: { id: newContactId },
			include: {
				contactFields: {
					include: {
						fieldDefinition: true
					},
					orderBy: {
						fieldDefinition: {
							sortOrder: 'asc'
						}
					}
				},
				contactGroups: {
					include: {
						group: true
					}
				}
			}
		})

		if (!createdContact) {
			throw new Error('Не удалось получить созданный контакт.')
		}

		return {
			success: true,
			message: 'Контакт успешно создан',
			contact: this.mapContactToResponse(createdContact)
		}
	}

	private async getFullContact(contactId: string) {
		const contact = await this.prisma.contact.findUnique({
			where: { id: contactId },
			include: {
				contactFields: {
					include: {
						fieldDefinition: true
					},
					orderBy: {
						fieldDefinition: {
							sortOrder: 'asc'
						}
					}
				},
				contactGroups: {
					include: {
						group: true
					}
				}
			}
		})
		if (!contact) {
			throw new Error('Не удалось получить контакт.')
		}
		return contact
	}

	private mapContactToResponse(
		contact: Awaited<ReturnType<typeof this.getFullContact>>
	): ContactResponseDto {
		return {
			id: contact.id,
			email: contact.email,
			status: contact.status,
			engagementScore: contact.engagementScore,
			lastActivityAt: contact.lastActivityAt,
			createdAt: contact.createdAt,
			updatedAt: contact.updatedAt,
			fields: contact.contactFields.map(cf => ({
				fieldKey: cf.fieldDefinition.key,
				fieldName: cf.fieldDefinition.name,
				fieldType: cf.fieldDefinition.fieldType,
				value: cf.value
			})),
			groups: contact.contactGroups.map(cg => ({
				id: cg.group.id,
				name: cg.group.name,
				color: cg.group.color
			}))
		}
	}
}
