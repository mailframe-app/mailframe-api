import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class ClickRedirectUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly config: ConfigService
	) {}

	public async execute(
		logId: string,
		url: string,
		signature?: string
	): Promise<string> {
		// Простая дополнительная проверка безопасности
		const trimmed = (url || '').trim()
		if (!/^https?:\/\//i.test(trimmed)) {
			throw new BadRequestException('u must be a URL with http/https')
		}
		if (trimmed.length > 2048) {
			throw new BadRequestException('u is too long')
		}

		// Проверка HMAC (если включена)
		const enabled =
			(
				this.config.get<string>('TRACKING_HMAC_ENABLED') || 'false'
			).toLowerCase() === 'true'
		if (enabled) {
			const secret = this.config.get<string>('TRACKING_HMAC_SECRET') || ''
			if (!secret) throw new BadRequestException('Signature required')
			const algo =
				(this.config.get<string>('TRACKING_HMAC_ALGO') as
					| 'sha256'
					| 'sha512') || 'sha256'
			const expected = crypto
				.createHmac(algo, secret)
				.update(`${logId}:${trimmed}`)
				.digest('hex')
			if (!signature || signature !== expected) {
				throw new BadRequestException('Invalid signature')
			}
		}

		// Проверим, что лог существует (для 404)
		const exists = await this.prisma.emailLog.findUnique({
			where: { id: logId },
			select: { id: true, campaignId: true, contactId: true }
		})
		if (!exists) throw new NotFoundException('Лог не найден')

		// Идемпотентное обновление clickedAt
		const { count } = await this.prisma.emailLog.updateMany({
			where: { id: logId, clickedAt: null },
			data: { clickedAt: new Date() }
		})

		if (count === 1) {
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId: exists.campaignId },
				update: { clicksCount: { increment: 1 } },
				create: {
					campaignId: exists.campaignId,
					recipientsCount: 0,
					sentCount: 0,
					failedCount: 0,
					opensCount: 0,
					clicksCount: 1
				}
			})
			// engagement: CLICK
			await this.prisma.contact.update({
				where: { id: exists.contactId },
				data: {
					engagementScore: {
						increment:
							Number(process.env.ENGAGEMENT_WEIGHT_CLICK) || 10
					},
					lastActivityAt: new Date()
				}
			})
		} else {
			this.logger.info(
				{ logId, campaignId: exists.campaignId },
				'Click already tracked (idempotent)'
			)
		}

		return trimmed
	}
}
