import { Injectable } from '@nestjs/common'

import { RedisService } from '@/core/redis/redis.service'
import { User } from '@/generated/client'

@Injectable()
export class CloseAllSessionsUsecase {
	constructor(private readonly redisService: RedisService) {}

	async execute(user: User, token: string) {
		const keys = await this.redisService.keys('sessions:*')

		const sessions = []
		const userSessions = []

		const promises = keys.map(async key => {
			const session = await this.redisService.hgetall(key)

			if (session.userId === user.id && session.token !== token) {
				sessions.push(key)
				userSessions.push(`user_sessions:${session.id}`)
			}

			return null
		})

		await Promise.all(promises)

		if (sessions.length > 0) {
			await Promise.all([
				...sessions.map(key => this.redisService.del(key)),
				...userSessions.map(key => this.redisService.del(key))
			])
		}

		return true
	}
}
