import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class UpdateThemeUsecase {
	constructor(private readonly prismaService: PrismaService) {}

	async execute(userId: string, theme: string) {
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
					theme: theme
				}
			}
		})

		return {
			status: 'success',
			message: 'Тема успешно обновлена'
		}
	}
}
