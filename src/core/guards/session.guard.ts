import {
	type CanActivate,
	type ExecutionContext,
	Injectable,
	UnauthorizedException
} from '@nestjs/common'
import type { Request } from 'express'

import { PrismaService } from '@/core/prisma/prisma.service'
import { RedisService } from '@/core/redis/redis.service'

@Injectable()
export class SessionAuthGuard implements CanActivate {
	public constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService
	) {}

	public async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest<Request>()

		const token = request.headers['x-session-token']

		if (!token) throw new UnauthorizedException('Unauthorized')

		const keys = await this.redisService.keys('sessions:*')

		const currentSession = await Promise.all(
			keys.map(async key => {
				const session = await this.redisService.hgetall(key)

				return session.token === token ? session : null
			})
		).then(sessions => sessions.find(Boolean))

		if (!currentSession)
			throw new UnauthorizedException('Сессия не найдена')

		await this.redisService.expire(
			`sessions:${currentSession.id}`,
			7 * 24 * 60 * 60
		)

		await this.redisService.expire(
			`user_sessions:${currentSession.id}`,
			7 * 24 * 60 * 60
		)

		const user = await this.prismaService.user.findUnique({
			where: {
				id: currentSession.userId
			}
		})

		if (!user) throw new UnauthorizedException('Unauthorized')

		request.user = user

		return true
	}
}
