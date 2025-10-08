import { Injectable } from '@nestjs/common'

import { InitializeUserContactFieldsUsecase } from '@/api/contacts/fields/usecase/InitializeUserContactFields/InitializeUserContactFields.usecase'
import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactStatus, type User } from '@/generated/client'

@Injectable()
export class PostRegistrationService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly initializeFields: InitializeUserContactFieldsUsecase
	) {}

	async setupNewUser(user: User, options?: { displayName?: string }) {
		// 1) Ensure system field definitions and backfill existing contacts' email values
		await this.initializeFields.execute(user.id)

		// 2) Create upsert self-contact
		const selfContact = await this.prisma.contact.upsert({
			where: { userId_email: { userId: user.id, email: user.email } },
			create: {
				userId: user.id,
				email: user.email.toLowerCase().trim(),
				status: ContactStatus.ACTIVE
			},
			update: {}
		})

		// 3) Backfill email field for self-contact explicitly
		const emailFieldDef =
			await this.prisma.userContactFieldDefinition.findUnique({
				where: { userId_key: { userId: user.id, key: 'email' } }
			})
		if (emailFieldDef) {
			await this.prisma.contactField.upsert({
				where: {
					contactId_fieldDefinitionId: {
						contactId: selfContact.id,
						fieldDefinitionId: emailFieldDef.id
					}
				},
				create: {
					contactId: selfContact.id,
					fieldDefinitionId: emailFieldDef.id,
					value: user.email.toLowerCase().trim()
				},
				update: { value: user.email.toLowerCase().trim() }
			})
		}

		// 4) Backfill fullName field for self-contact from displayName if provided
		if (options?.displayName) {
			const fullNameDef =
				await this.prisma.userContactFieldDefinition.findUnique({
					where: { userId_key: { userId: user.id, key: 'fullName' } }
				})
			if (fullNameDef) {
				await this.prisma.contactField.upsert({
					where: {
						contactId_fieldDefinitionId: {
							contactId: selfContact.id,
							fieldDefinitionId: fullNameDef.id
						}
					},
					create: {
						contactId: selfContact.id,
						fieldDefinitionId: fullNameDef.id,
						value: options.displayName
					},
					update: { value: options.displayName }
				})
			}
		}
	}
}
