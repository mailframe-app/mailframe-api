import { Injectable, UnauthorizedException } from '@nestjs/common'

import { RedisService } from '@/core/redis/redis.service'

@Injectable()
export class CloseSessionUsecase {
	constructor(private readonly redisService: RedisService) {}

	async execute(id: string) {
		const session = await this.redisService.hgetall(`sessions:${id}`)

		if (!session) throw new UnauthorizedException('Сессия не найдена')

		await this.redisService.del(`sessions:${session.id}`)
		await this.redisService.del(`user_sessions:${session.id}`)

		return true
	}
}
