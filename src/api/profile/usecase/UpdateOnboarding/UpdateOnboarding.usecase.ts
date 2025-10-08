import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class UpdateOnboardingUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(userId: string, isCompleted: boolean) {
		const user = await this.prismaService.user.findUnique({
			where: { id: userId },
			select: { preferences: true }
		})
		const currentPreferences =
			(user.preferences as Record<string, any>) || {}

		await this.prismaService.user.update({
			where: { id: userId },
			data: {
				preferences: {
					...currentPreferences,
					isOnboardingCompleted: isCompleted
				}
			}
		})

		return {
			status: 'success',
			message: isCompleted
				? 'Онбординг успешно завершен'
				: 'Статус онбординга успешно сброшен'
		}
	}
}
