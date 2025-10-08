import { Injectable } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CampaignValidator } from '../utils/campaign-validator.util'
import { CampaignErrorHandler } from '../utils/error-handler.util'

interface CampaignDetails {
	id: string
	name: string
	status: string
	subject: string | null
	scheduledAt: Date | null
	sentAt: Date | null
	createdAt: Date
	updatedAt: Date
	templateName: string | null
	variableMapping: any | null
	userId: string | null
	templateId: string | null
	contactGroupId: string | null
	smtpSettingsId: string | null
}

@Injectable()
export class GetCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly validator: CampaignValidator,
		private readonly logger: PinoLogger,
		private readonly errorHandler: CampaignErrorHandler
	) {}

	public async execute(id: string, userId: string) {
		try {
			// Получаем кампанию с полной информацией
			const campaign = (await this.prisma.campaign.findUnique({
				where: { id },
				select: {
					id: true,
					name: true,
					status: true,
					subject: true,
					scheduledAt: true,
					sentAt: true,
					createdAt: true,
					updatedAt: true,
					templateName: true,
					variableMapping: true,
					userId: true,
					templateId: true,
					contactGroupId: true,
					smtpSettingsId: true
				}
			})) as CampaignDetails | null

			// Проверяем доступ к кампании
			if (!campaign) {
				return this.validator.campaignNotFound()
			}

			if (campaign.userId !== userId) {
				return this.validator.campaignAccessDenied()
			}

			// Удаляем userId из ответа
			const { userId: _omit, ...safe } = campaign
			return safe
		} catch (error) {
			return this.errorHandler.handleGetError(error, {
				campaignId: id,
				userId
			})
		}
	}
}
