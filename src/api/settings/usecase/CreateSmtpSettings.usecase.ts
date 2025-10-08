import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EncryptionService } from '@/libs/encryption/encryption.service'

import { SmtpSettingsDto } from '../dtos/smtp-settings.dto'

@Injectable()
export class CreateSmtpSettingsUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly encryptionService: EncryptionService
	) {}

	async execute(userId: string, dto: SmtpSettingsDto) {
		if (dto.isDefault) {
			await this.prismaService.smtpSettings.updateMany({
				where: { userId },
				data: { isDefault: false }
			})
		}

		// Шифруем пароль, если он предоставлен
		const data = { ...dto }
		if (data.smtpPassword) {
			data.smtpPassword = this.encryptionService.encrypt(
				data.smtpPassword
			)
		}

		const created = await this.prismaService.smtpSettings.create({
			data: {
				...data,
				user: { connect: { id: userId } }
			}
		})

		// Маскируем пароль в ответе
		return this.maskPasswordInResponse(created)
	}

	private maskPasswordInResponse(settings: Record<string, any>) {
		return {
			...settings,
			smtpPassword: '[MASKED]'
		}
	}
}
