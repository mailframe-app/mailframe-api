import { ConflictException, Injectable } from '@nestjs/common'
import { randomBytes } from 'crypto'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EmailVerificationStatus, User } from '@/generated/client'
import { MailService } from '@/libs/mail/mail.service'

@Injectable()
export class EmailVerificationUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly mailService: MailService
	) {}

	async execute(command: User) {
		const emailVerification =
			await this.prismaService.emailVerification.findUnique({
				where: {
					userId: command.id
				}
			})

		if (
			emailVerification &&
			emailVerification.status === EmailVerificationStatus.VERIFIED
		) {
			throw new ConflictException('Эта почта уже подтверждена')
		}

		if (emailVerification) {
			await this.prismaService.emailVerification.delete({
				where: {
					userId: command.id
				}
			})
		}

		const token = randomBytes(64).toString('hex')

		const expiry = new Date()
		expiry.setHours(expiry.getHours() + 1)

		await this.prismaService.emailVerification.upsert({
			where: {
				token,
				userId: command.id
			},
			update: {
				token,
				expiry
			},
			create: {
				token,
				expiry,
				user: {
					connect: {
						id: command.id
					}
				}
			}
		})

		await this.mailService.sendEmailVerification(command, token)

		return {
			success: true,
			message:
				'Письмо для подтверждения отправлено. Проверьте вашу почту.'
		}
	}
}
