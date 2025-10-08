import { Injectable } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'

import { RedisService } from '@/core/redis/redis.service'

@Injectable()
export class SessionService {
	public constructor(private readonly redisService: RedisService) {}

	@Cron(CronExpression.EVERY_6_HOURS)
	public async cleanupSessions() {
		const userSessions = await this.redisService.keys(`user_sessions:*`)

		for (const userSession of userSessions) {
			const sessions = await this.redisService.hgetall(userSession)

			for (const sessionId in sessions) {
				const existSession = await this.redisService.exists(
					`sessions:${sessionId}`
				)

				if (!existSession) {
					await this.redisService.hdel(userSession, sessionId)
				}
			}
		}
	}
}
