import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EmailVerificationStatus } from '@/generated/client'

@Injectable()
export class VerifyEmailUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(command: string) {
		const emailVerification =
			await this.prismaService.emailVerification.findUnique({
				where: {
					token: command
				}
			})

		if (!emailVerification) {
			throw new NotFoundException('Токен не найден')
		}

		if (new Date() > emailVerification.expiry) {
			throw new BadRequestException('Срок действия токена истек')
		}

		await this.prismaService.emailVerification.update({
			where: {
				token: command
			},
			data: {
				expiry: null,
				status: EmailVerificationStatus.VERIFIED
			}
		})

		return {
			success: true,
			message: 'Почта успешно подтверждена'
		}
	}
}
