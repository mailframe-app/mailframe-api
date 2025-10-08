import { Injectable, NotFoundException } from '@nestjs/common'

import { RedisService } from '@/core/redis/redis.service'

@Injectable()
export class LogoutUsecase {
	constructor(private readonly redisService: RedisService) {}

	async execute(token: string) {
		const keys = await this.redisService.keys('sessions:*')

		const currentSession = await Promise.all(
			keys.map(async key => {
				const session = await this.redisService.hgetall(key)

				return session.token === token ? session : null
			})
		).then(sessions => sessions.find(Boolean))

		if (!currentSession) throw new NotFoundException('Сессия не найдена')

		await this.redisService.del(`sessions:${currentSession.id}`)
		await this.redisService.del(`user_sessions:${currentSession.id}`)

		return true
	}
}
