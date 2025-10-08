import { Injectable, UnauthorizedException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { EmailVerificationStatus, User } from '@/generated/client'

@Injectable()
export class ProfileUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(command: User) {
		const emailVerification =
			await this.prismaService.emailVerification.findUnique({
				where: {
					userId: command.id
				}
			})

		if (command.isBlocked) {
			throw new UnauthorizedException('Пользователь заблокирован')
		}

		return {
			id: command.id,
			displayName: command.displayName,
			email: command.email,
			avatar: command.avatar,
			role: command.role,
			city: command.city,
			organization: command.organization,
			birthDate: command.birthDate,
			timezone: (command.preferences as { timezone: string })?.timezone,
			theme: (command.preferences as { theme: string })?.theme,
			isOnboardingCompleted: (
				command.preferences as { isOnboardingCompleted: boolean }
			)?.isOnboardingCompleted,
			isEmailVerified: emailVerification
				? emailVerification.status === EmailVerificationStatus.VERIFIED
				: false
		}
	}
}
