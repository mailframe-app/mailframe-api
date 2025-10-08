import { Injectable, NotFoundException } from '@nestjs/common'
import { randomBytes } from 'crypto'

import { PrismaService } from '@/core/prisma/prisma.service'
import { MailService } from '@/libs/mail/mail.service'

import { SendPasswordResetRequest } from '../dtos'

@Injectable()
export class RequestPasswordResetUsecase {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly mailService: MailService
	) {}

	async execute(command: SendPasswordResetRequest) {
		const { email } = command

		const user = await this.prismaService.user.findUnique({
			where: {
				email
			}
		})

		if (!user)
			throw new NotFoundException('Пользователь с таким email не найден.')

		const token = randomBytes(64).toString('hex')

		const expiry = new Date()
		expiry.setHours(expiry.getHours() + 1)

		await this.prismaService.passwordReset.upsert({
			where: {
				userId: user.id
			},
			update: {
				token,
				expiry
			},
			create: {
				token,
				expiry,
				userId: user.id
			}
		})

		await this.mailService.sendPasswordReset(user, token)

		return {
			success: true,
			message:
				'Письмо для сброса пароля отправлено. Проверьте вашу почту.'
		}
	}
}
