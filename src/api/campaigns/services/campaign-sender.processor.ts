import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'
import * as nodemailer from 'nodemailer'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EncryptionService } from '@/libs/encryption/encryption.service'

import { CampaignHtmlService } from './campaign-html.service'
import { HtmlTrackingService } from './html-tracking.service'

interface SendCampaignJobData {
	campaignId: string
	retryFailed?: boolean
}

function chunk<T>(arr: T[], size: number): T[][] {
	const res: T[][] = []
	for (let i = 0; i < arr.length; i += size) res.push(arr.slice(i, i + size))
	return res
}

function sleep(ms: number) {
	return new Promise(resolve => setTimeout(resolve, ms))
}

function classifySmtpError(error: any): 'SOFT' | 'HARD' {
	const responseCode: number | undefined = error?.responseCode
	if (typeof responseCode === 'number') {
		if (responseCode >= 500) return 'HARD'
		if (responseCode >= 400) return 'SOFT'
	}
	const code = error?.code as string | undefined
	const softCodes = new Set([
		'ETIMEDOUT',
		'ECONNECTION',
		'ESOCKET',
		'ECONNRESET',
		'ETLS',
		'EPIPE',
		'EAI_AGAIN'
	])
	if (code && softCodes.has(code)) return 'SOFT'
	if (code === 'EAUTH') return 'HARD'
	const msg = String(error?.message || '').toLowerCase()
	if (
		msg.includes('rate') ||
		msg.includes('throttle') ||
		msg.includes('temporar')
	)
		return 'SOFT'
	return 'HARD'
}

async function verifyWithTimeout(
	transporter: nodemailer.Transporter,
	timeoutMs: number
): Promise<void> {
	const to = timeoutMs && timeoutMs > 0 ? timeoutMs : 15000
	await Promise.race([
		transporter.verify(),
		new Promise((_r, rej) =>
			setTimeout(() => rej(new Error('SMTP verify timeout')), to)
		)
	])
}

@Processor('campaigns')
@Injectable()
export class CampaignSenderProcessor extends WorkerHost {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly htmlService: CampaignHtmlService,
		private readonly trackingService: HtmlTrackingService,
		private readonly config: ConfigService,
		private readonly encryptionService: EncryptionService
	) {
		super()
	}

	public async process(job: Job<SendCampaignJobData>) {
		const { campaignId, retryFailed } = job.data

		const campaign = await this.prisma.campaign.findUnique({
			where: { id: campaignId },
			include: {
				smtpSettings: true,
				contactGroup: {
					include: { contactMembers: { include: { contact: true } } }
				}
			}
		})
		if (!campaign) {
			this.logger.error({ campaignId }, 'Campaign not found')
			return
		}

		if (campaign.status === 'CANCELED') {
			this.logger.warn(
				{ campaignId },
				'Campaign already canceled before processing started'
			)
			return
		}
		await this.prisma.campaign.update({
			where: { id: campaignId },
			data: { status: 'SENDING' }
		})

		const smtpPassPlain = campaign.smtpSettings.smtpPassword
			? this.encryptionService.decrypt(campaign.smtpSettings.smtpPassword)
			: undefined

		const smtpDebug =
			(
				this.config.get<string>('CAMPAIGN_SMTP_DEBUG') || 'false'
			).toLowerCase() === 'true'
		const connectionTimeout =
			Number(
				this.config.get<number>('CAMPAIGN_SMTP_CONNECTION_TIMEOUT_MS')
			) || undefined
		const greetingTimeout =
			Number(
				this.config.get<number>('CAMPAIGN_SMTP_GREETING_TIMEOUT_MS')
			) || undefined
		const socketTimeout =
			Number(
				this.config.get<number>('CAMPAIGN_SMTP_SOCKET_TIMEOUT_MS')
			) || undefined
		const sendTimeoutMs =
			Number(this.config.get<number>('CAMPAIGN_SMTP_SEND_TIMEOUT_MS')) ||
			socketTimeout ||
			30000
		const tlsRejectUnauthorized =
			(
				this.config.get<string>(
					'CAMPAIGN_SMTP_TLS_REJECT_UNAUTHORIZED'
				) || 'true'
			).toLowerCase() === 'true'
		const tlsMinVersion =
			this.config.get<string>('CAMPAIGN_SMTP_TLS_MIN_VERSION') ||
			undefined
		const tlsCiphers =
			this.config.get<string>('CAMPAIGN_SMTP_TLS_CIPHERS') || undefined
		const requireTLS =
			(
				this.config.get<string>('CAMPAIGN_SMTP_REQUIRE_TLS') || 'false'
			).toLowerCase() === 'true'
		const clientName =
			this.config.get<string>('CAMPAIGN_SMTP_CLIENT_NAME') || undefined

		const transporter = nodemailer.createTransport({
			host: campaign.smtpSettings.smtpHost,
			port: campaign.smtpSettings.smtpPort,
			secure: campaign.smtpSettings.smtpSecure,
			requireTLS,
			name: clientName,
			auth:
				campaign.smtpSettings.smtpUser && smtpPassPlain
					? {
							user: campaign.smtpSettings.smtpUser,
							pass: smtpPassPlain
						}
					: undefined,
			connectionTimeout,
			greetingTimeout,
			socketTimeout,
			// TODO: remove this
			logger: smtpDebug,
			debug: smtpDebug,
			tls: {
				rejectUnauthorized: tlsRejectUnauthorized,
				minVersion: tlsMinVersion as any,
				ciphers: tlsCiphers
			}
		})

		// Preflight verify, чтобы не виснуть на первом письме
		try {
			await verifyWithTimeout(
				transporter,
				connectionTimeout || greetingTimeout || socketTimeout || 15000
			)
		} catch (e) {
			const message = (e as Error).message
			await this.prisma.campaign.update({
				where: { id: campaignId },
				data: { status: 'DRAFT', sentAt: null }
			})
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId },
				update: {},
				create: { campaignId }
			})
			this.logger.error(
				{ campaignId, error: message },
				'SMTP verify failed; reverting to DRAFT'
			)
			return
		}

		const host = this.config.getOrThrow<string>('APPLICATION_URL')
		const batchSize =
			Number(this.config.get<number>('CAMPAIGN_BATCH_SIZE')) || 100
		const msgRate =
			Number(this.config.get<number>('CAMPAIGN_MESSAGE_RATE')) || 10 // msgs per second
		const perMessageDelay = msgRate > 0 ? Math.floor(1000 / msgRate) : 0
		const sendConcurrency =
			Number(this.config.get<number>('CAMPAIGN_SEND_CONCURRENCY')) || 5

		let recipients = campaign.contactGroup.contactMembers
			.map(m => m.contact)
			.filter(c => c.status === 'ACTIVE' && !c.isDeleted)
		if (retryFailed) {
			const failedLogs = await this.prisma.emailLog.findMany({
				where: { campaignId, status: 'FAILED' },
				select: { contactId: true }
			})
			const failedSet = new Set(failedLogs.map(l => l.contactId))
			recipients = recipients.filter(c => failedSet.has(c.id))
			this.logger.info(
				{ campaignId, count: recipients.length },
				'Retry FAILED mode: recipients filtered'
			)
		}
		if (retryFailed) {
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId },
				update: {},
				create: { campaignId, recipientsCount: recipients.length }
			})
		} else {
			await this.prisma.campaignAnalytics.upsert({
				where: { campaignId },
				update: { recipientsCount: recipients.length },
				create: { campaignId, recipientsCount: recipients.length }
			})
		}

		let sentCountLocal = 0
		let failedCountLocal = 0

		for (const group of chunk(recipients, batchSize)) {
			// Проверяем отмену перед каждым батчем
			const fresh = await this.prisma.campaign.findUnique({
				where: { id: campaignId },
				select: { status: true }
			})
			if (fresh?.status === 'CANCELED') {
				this.logger.warn(
					{ campaignId },
					'Campaign canceled during processing'
				)
				return
			}
			// Параллельная отправка с ограничением sendConcurrency
			let idx = 0
			while (idx < group.length) {
				const slice = group.slice(idx, idx + sendConcurrency)
				await Promise.all(
					slice.map(async contact => {
						let logId: string | undefined
						try {
							let html = campaign.templateHtml || ''
							const mapping: Record<string, any> =
								(campaign as any).variableMapping || {}
							for (const [placeholder, cfg] of Object.entries(
								mapping
							)) {
								const fieldKey = (cfg as any)?.fieldKey
								const defVal = (cfg as any)?.default ?? ''
								const value = await this.getContactFieldValue(
									contact.id,
									fieldKey,
									defVal
								)
								html = html.replaceAll(placeholder, value)
							}
							html = this.htmlService.wrapContentInTemplate(html)

							// Создаем лог ПЕРЕД отправкой, чтобы избежать race conditions
							const log = await this.prisma.emailLog.create({
								data: {
									campaignId,
									contactId: contact.id,
									status: 'PENDING'
								}
							})
							logId = log.id

							html = this.trackingService.injectTracking(
								html,
								log.id,
								host
							)
							const unsubscribeUrl =
								this.trackingService.buildUnsubscribeUrl(
									host,
									log.id
								)
							html = html.replaceAll(
								'{{unsubscribe_url}}',
								unsubscribeUrl
							)

							await Promise.race([
								transporter.sendMail({
									from: campaign.smtpSettings.smtpFromName
										? `${campaign.smtpSettings.smtpFromName} <${campaign.smtpSettings.smtpFromEmail}>`
										: campaign.smtpSettings.smtpFromEmail,
									to: contact.email,
									subject:
										campaign.subject ||
										campaign.templateName ||
										'Email',
									html,
									headers: {
										'List-Unsubscribe': `<${unsubscribeUrl}>`
									}
								}),
								sleep(sendTimeoutMs).then(() => {
									throw new Error('Send timeout')
								})
							])
							sentCountLocal++
							await this.prisma.emailLog.update({
								where: { id: log.id },
								data: { status: 'SENT', sentAt: new Date() }
							})
							await this.prisma.campaignAnalytics.upsert({
								where: { campaignId },
								update: { sentCount: { increment: 1 } },
								create: { campaignId, sentCount: 1 }
							})
							// engagement: SENT
							await this.prisma.contact.update({
								where: { id: contact.id },
								data: {
									engagementScore: {
										increment:
											Number(
												this.config.get<number>(
													'ENGAGEMENT_WEIGHT_SENT'
												)
											) || 1
									},
									lastActivityAt: new Date()
								}
							})
						} catch (error) {
							failedCountLocal++
							const severity = classifySmtpError(error)
							if (logId) {
								// Если лог уже создан, обновляем его
								await this.prisma.emailLog.update({
									where: { id: logId },
									data: {
										status: 'FAILED',
										errorMessage: `[${severity}] ${(error as Error).message}`
									}
								})
							} else {
								// Если лог не был создан (ошибка до .create()), создаем FAILED лог
								await this.prisma.emailLog.create({
									data: {
										campaignId,
										contactId: contact.id,
										status: 'FAILED',
										errorMessage: `[PRE-FLIGHT] ${(error as Error).message}`
									}
								})
							}
							await this.prisma.campaignAnalytics.upsert({
								where: { campaignId },
								update: { failedCount: { increment: 1 } },
								create: { campaignId, failedCount: 1 }
							})
							// engagement: FAIL
							const delta =
								severity === 'HARD'
									? Number(
											this.config.get<number>(
												'ENGAGEMENT_WEIGHT_HARD_FAIL'
											)
										) || -30
									: Number(
											this.config.get<number>(
												'ENGAGEMENT_WEIGHT_SOFT_FAIL'
											)
										) || 0
							if (delta !== 0) {
								await this.prisma.contact.update({
									where: { id: contact.id },
									data: {
										engagementScore: { increment: delta },
										lastActivityAt: new Date()
									}
								})
							}
						}
						// общий rate-limit (между письмами)
						if (perMessageDelay > 0) {
							await sleep(perMessageDelay)
						}
					})
				)
				idx += sendConcurrency
			}
		}

		// Финальная проверка отмены перед завершением
		const current = await this.prisma.campaign.findUnique({
			where: { id: campaignId },
			select: { status: true }
		})
		if (current?.status === 'CANCELED') {
			this.logger.warn(
				{ campaignId },
				'Campaign canceled before finalize'
			)
			return
		}

		if (sentCountLocal === 0 && failedCountLocal > 0) {
			await this.prisma.campaign.update({
				where: { id: campaignId },
				data: { status: 'DRAFT', sentAt: null }
			})
			this.logger.warn(
				{ campaignId, failedCountLocal },
				'Campaign failed completely, reverted to DRAFT'
			)
		} else {
			await this.prisma.campaign.update({
				where: { id: campaignId },
				data: { status: 'SENT', sentAt: new Date() }
			})
			this.logger.info(
				{ campaignId, sentCountLocal, failedCountLocal },
				'Campaign processed'
			)
		}
	}

	private async getContactFieldValue(
		contactId: string,
		fieldKey: string,
		defVal: string
	): Promise<string> {
		if (!fieldKey) return defVal
		const field = await this.prisma.contactField.findFirst({
			where: { contactId, fieldDefinition: { key: fieldKey } },
			select: { value: true }
		})
		return field?.value || defVal
	}
}
