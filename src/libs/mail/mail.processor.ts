import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { MailService } from './mail.service'

@Processor('mail')
@Injectable()
export class MailProcessor extends WorkerHost {
	public constructor(
		private readonly mailService: MailService,
		private readonly logger: PinoLogger
	) {
		super()
	}

	public async process(
		job: Job<{ email: string; subject: string; html: string }>
	): Promise<void> {
		const { email, subject, html } = job.data

		try {
			await this.mailService.sendMail(email, subject, html)

			this.logger.info(`📧 Email successfully sent to ${email}`)
		} catch (error) {
			this.logger.error(
				`❌ Error sending email to ${email}: ${error.message}`
			)
			throw error
		}
	}
}
