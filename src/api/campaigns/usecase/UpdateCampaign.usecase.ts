import { Injectable } from '@nestjs/common'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { UpdateCampaignDto } from '../dtos/update-campaign.dto'
import { CampaignValidator } from '../utils/campaign-validator.util'
import { CampaignErrorHandler } from '../utils/error-handler.util'

interface CampaignData {
	id: string
	userId: string | null
	name: string | null
	status: string
	subject: string | null
	smtpSettingsId: string | null
	contactGroupId: string | null
	templateId: string | null
	scheduledAt: Date | null
}

@Injectable()
export class UpdateCampaignUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly validator: CampaignValidator,
		private readonly errorHandler: CampaignErrorHandler
	) {}

	public async execute(id: string, dto: UpdateCampaignDto, userId: string) {
		try {
			// Проверяем доступ к кампании и что она в статусе DRAFT
			const campaign =
				await this.validator.validateCampaignAccess<CampaignData>(
					id,
					userId,
					['DRAFT']
				)

			// Проверяем доступ к связанным ресурсам, если они указаны в DTO
			if (dto.smtpSettingsId) {
				await this.validator.validateSmtpSettingsAccess(
					dto.smtpSettingsId,
					userId
				)
			}

			if (dto.contactGroupId) {
				await this.validator.validateContactGroupAccess(
					dto.contactGroupId,
					userId
				)
			}

			if (dto.templateId) {
				await this.validator.validateTemplateAccess(
					dto.templateId,
					userId
				)
			}

			const updated = await this.prisma.campaign.update({
				where: { id },
				data: {
					name: dto.name ?? campaign.name,
					subject: dto.subject ?? campaign.subject,
					smtpSettingsId:
						dto.smtpSettingsId ?? campaign.smtpSettingsId,
					contactGroupId:
						dto.contactGroupId ?? campaign.contactGroupId,
					templateId: dto.templateId ?? campaign.templateId,
					scheduledAt: dto.scheduledAt
						? new Date(dto.scheduledAt)
						: campaign.scheduledAt
				}
			})

			this.logger.info(
				{ campaignId: updated.id, userId },
				'Campaign draft updated'
			)
			return updated
		} catch (error) {
			return this.errorHandler.handleUpdateError(error, {
				campaignId: id,
				userId
			})
		}
	}
}
