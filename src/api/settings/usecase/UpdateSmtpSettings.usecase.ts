import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EncryptionService } from '@/libs/encryption/encryption.service'

import { UpdateSmtpSettingsDto } from '../dtos/update-smtp-settings.dto'

@Injectable()
export class UpdateSmtpSettingsUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly encryptionService: EncryptionService
	) {}

	async execute(
		userId: string,
		settingsId: string,
		dto: UpdateSmtpSettingsDto
	) {
		const existingSettings =
			await this.prismaService.smtpSettings.findFirst({
				where: {
					id: settingsId,
					userId
				}
			})

		if (!existingSettings) {
			throw new NotFoundException('Настройки SMTP не найдены')
		}

		if (dto.isDefault) {
			await this.prismaService.smtpSettings.updateMany({
				where: {
					userId,
					id: { not: settingsId }
				},
				data: { isDefault: false }
			})
		}

		// Создаем копию DTO для изменений
		const data = { ...dto }

		// Шифруем пароль, только если он предоставлен
		if (data.smtpPassword) {
			data.smtpPassword = this.encryptionService.encrypt(
				data.smtpPassword
			)
		} else {
			// Если пароль не предоставлен, удаляем его из данных обновления,
			// чтобы не перезаписать существующий пароль на undefined
			delete data.smtpPassword
		}

		const updated = await this.prismaService.smtpSettings.update({
			where: { id: settingsId },
			data
		})

		// Маскируем пароль в ответе
		return this.maskPasswordInResponse(updated)
	}

	private maskPasswordInResponse(settings: Record<string, any>) {
		return {
			...settings,
			smtpPassword: '[MASKED]'
		}
	}
}
