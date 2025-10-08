import { Injectable } from '@nestjs/common'

import { RedisService } from '@/core/redis/redis.service'
import { User } from '@/generated/client'

import { SessionResponse } from '../../dtos'

interface SessionData {
	id: string
	userId: string
	token: string
}

interface UserSessionDetails {
	ip: string
	createdAt: string
	geo: {
		name: string
		capital: string
	}
	browser: {
		name: string
	}
	os: {
		name: string
	}
}

@Injectable()
export class GetAllSessionsUsecase {
	constructor(private readonly redisService: RedisService) {}

	async execute(user: User, token: string): Promise<SessionResponse[]> {
		const keys = await this.redisService.keys('sessions:*')

		let currentSession: SessionResponse | null = null

		const promises = keys.map(async key => {
			const session = (await this.redisService.hgetall(
				key
			)) as unknown as SessionData

			if (session.token === token) {
				currentSession = await this.getSessionDetails(session)

				return null
			}

			if (session.userId === user.id) {
				const sessionDetails = await this.getSessionDetails(session)

				return sessionDetails
			}

			return null
		})

		const userSessions = (await Promise.all(promises)).filter(Boolean)

		if (currentSession) {
			return [currentSession, ...userSessions]
		}

		return userSessions
	}

	private async getSessionDetails(
		session: SessionData
	): Promise<SessionResponse | null> {
		if (!session || !session.id) {
			return null
		}

		try {
			const keys = await this.redisService.keys(
				`user_sessions:${session.id}`
			)
			if (!keys.length) {
				return null
			}

			const rawData = await this.redisService.get(keys[0])
			if (!rawData) return null

			const userSession = JSON.parse(rawData) as UserSessionDetails

			return {
				id: session.id,
				ip: userSession.ip,
				createdAt: new Date(userSession.createdAt),
				country: userSession.geo?.name || 'Unknown',
				city: userSession.geo?.capital || 'Unknown',
				browser: userSession.browser?.name || 'Unknown',
				os: userSession.os?.name || 'Unknown'
			}
		} catch (error) {
			console.error('Error getting session details:', error)
			return null
		}
	}
}
