import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class GetSmtpSettingsUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(userId: string) {
		const settings = await this.prismaService.smtpSettings.findMany({
			where: { userId }
		})

		// Маскируем пароль в каждой записи
		return settings.map(setting => ({
			...setting,
			smtpPassword: setting.smtpPassword ? '[MASKED]' : null
		}))
	}
}
