import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactStatus } from '@/generated/client'

@Injectable()
export class UnsubscribeUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly config: ConfigService
	) {}

	public async execute(logId: string, signature?: string) {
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
				.update(`${logId}:unsubscribe`)
				.digest('hex')
			if (!signature || signature !== expected) {
				throw new BadRequestException('Invalid signature')
			}
		}

		const log = await this.prisma.emailLog.findUnique({
			where: { id: logId },
			select: { id: true, contactId: true, campaignId: true }
		})
		if (!log) throw new NotFoundException('Лог не найден')

		// Идемпотентно помечаем контакт как отписанный
		const updated = await this.prisma.contact.updateMany({
			where: {
				id: log.contactId,
				status: { not: ContactStatus.UNSUBSCRIBED }
			},
			data: { status: ContactStatus.UNSUBSCRIBED }
		})

		if (updated.count === 1) {
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId: log.campaignId },
				update: { unsubscribesCount: { increment: 1 } },
				create: { campaignId: log.campaignId, unsubscribesCount: 1 }
			})
			// engagement: UNSUBSCRIBE
			const unsubReset =
				(
					this.config.get<string>('ENGAGEMENT_UNSUB_RESET') || 'true'
				).toLowerCase() === 'true'
			const penalty =
				Number(this.config.get<number>('ENGAGEMENT_WEIGHT_UNSUB')) ||
				-50
			if (unsubReset) {
				await this.prisma.contact.update({
					where: { id: log.contactId },
					data: { engagementScore: 0, lastActivityAt: new Date() }
				})
			} else if (penalty !== 0) {
				await this.prisma.contact.update({
					where: { id: log.contactId },
					data: {
						engagementScore: { increment: penalty },
						lastActivityAt: new Date()
					}
				})
			}
		} else {
			this.logger.info(
				{ logId, campaignId: log.campaignId, contactId: log.contactId },
				'Contact already unsubscribed (idempotent)'
			)
		}

		return { success: true }
	}
}
