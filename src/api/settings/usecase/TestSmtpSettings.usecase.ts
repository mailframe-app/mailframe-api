import { Injectable, NotFoundException } from '@nestjs/common'
import { createTransport } from 'nodemailer'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EncryptionService } from '@/libs/encryption/encryption.service'

import { SmtpSettingsDto } from '../dtos/smtp-settings.dto'

@Injectable()
export class TestSmtpSettingsUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly encryptionService: EncryptionService
	) {}

	async execute(
		userId: string,
		settingsId?: string,
		testSettings?: SmtpSettingsDto
	) {
		let smtpSettings: SmtpSettingsDto

		if (settingsId) {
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

			smtpSettings = {
				...existingSettings,
				smtpPassword: existingSettings.smtpPassword
					? this.encryptionService.decrypt(
							existingSettings.smtpPassword
						)
					: undefined
			}
		} else if (testSettings) {
			smtpSettings = testSettings
		} else {
			throw new NotFoundException(
				'Необходимо указать ID настроек или предоставить тестовые настройки'
			)
		}

		try {
			// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
			const transporter = createTransport({
				host: smtpSettings.smtpHost,
				port: smtpSettings.smtpPort,
				secure: smtpSettings.smtpSecure ?? false,
				auth: smtpSettings.smtpUser
					? {
							user: smtpSettings.smtpUser,
							pass: smtpSettings.smtpPassword
						}
					: undefined
			})
			// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
			const verificationResult = await transporter.verify()

			if (settingsId) {
				await this.prismaService.smtpSettings.update({
					where: { id: settingsId },
					data: {
						isValid: true,
						lastError: null
					}
				})
			}

			return {
				success: true,
				message: 'Соединение с SMTP сервером успешно установлено',
				// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
				details: verificationResult
			}
		} catch (error) {
			const errorMessage =
				error instanceof Error
					? error.message
					: 'An unknown error occurred'
			const errorDetails = error instanceof Error ? error : {}

			if (settingsId) {
				await this.prismaService.smtpSettings.update({
					where: { id: settingsId },
					data: {
						isValid: false,
						lastError: errorMessage
					}
				})
			}

			return {
				success: false,
				message: 'Не удалось подключиться к SMTP серверу',
				error: errorMessage,
				details: errorDetails
			}
		}
	}
}
