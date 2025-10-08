import { MailerService } from '@nestjs-modules/mailer'
import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, InternalServerErrorException } from '@nestjs/common'
import { render } from '@react-email/components'
import { Queue } from 'bullmq'

import type { User } from '@/generated/client'

import { EmailVerificationTemplate } from './templates/email-verification.template'
import { MfaCodeTemplate } from './templates/mfa-code.template'
import { ResetPasswordTemplate } from './templates/reset-password.template'

@Injectable()
export class MailService {
	public constructor(
		private readonly mailerService: MailerService,
		@InjectQueue('mail') private readonly queue: Queue
	) {}

	public async sendEmailVerification(user: User, token: string) {
		const html = await render(EmailVerificationTemplate({ user, token }))

		await this.queue.add(
			'send-email',
			{
				email: user.email,
				subject: 'Верификация почты для MailFrame',
				html
			},
			{
				removeOnComplete: true,
				attempts: 5,
				backoff: {
					type: 'exponential',
					delay: 5000
				}
			}
		)

		return true
	}

	public async sendPasswordReset(user: User, token: string) {
		const html = await render(ResetPasswordTemplate({ user, token }))

		await this.queue.add(
			'send-email',
			{
				email: user.email,
				subject: 'Сброс пароля для MailFrame',
				html
			},
			{
				removeOnComplete: true,
				attempts: 5,
				backoff: {
					type: 'exponential',
					delay: 5000
				}
			}
		)

		return true
	}

	public async sendMfaCode(email: string, code: string) {
		const subject = 'Код двухфакторной аутентификации для MailFrame'
		const html = await render(MfaCodeTemplate({ code }))

		try {
			await this.mailerService.sendMail({
				to: email,
				subject,
				html
			})
			return true
		} catch (error: unknown) {
			console.error(
				`Failed to send MFA code to ${email}:`,
				error instanceof Error ? error.message : error
			)
			throw new InternalServerErrorException(
				'Не удалось отправить код подтверждения.'
			)
		}
	}

	public sendMail(email: string, subject: string, html: string) {
		return this.mailerService.sendMail({
			to: email,
			subject,
			html
		})
	}
}
