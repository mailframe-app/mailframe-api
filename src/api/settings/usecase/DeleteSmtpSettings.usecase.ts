import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class DeleteSmtpSettingsUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(userId: string, settingsId: string) {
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

		await this.prismaService.smtpSettings.delete({
			where: { id: settingsId }
		})

		return { success: true }
	}
}
