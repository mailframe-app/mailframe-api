import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { randomBytes } from 'crypto'

import { AllowedProvider } from '@/api/oauth/interfaces'
import { OAuthService } from '@/api/oauth/oauth.service'
import { PostRegistrationService } from '@/api/users/post-registration.service'
import { PrismaService } from '@/core/prisma/prisma.service'
import { RedisService } from '@/core/redis/redis.service'
import {
	AccountProvider,
	EmailVerificationStatus,
	type User
} from '@/generated/client'

@Injectable()
export class ExternalService {
	private readonly providerMap: Record<AllowedProvider, AccountProvider> = {
		google: AccountProvider.GOOGLE,
		yandex: AccountProvider.YANDEX
	}

	public constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService,
		private readonly oauthService: OAuthService,
		private readonly postRegistration: PostRegistrationService
	) {}

	public async fetchStatus(user: User) {
		const accounts = await this.prismaService.externalAccount.findMany({
			where: {
				userId: user.id
			}
		})

		const status = {
			google: accounts.some(
				account => account.provider === AccountProvider.GOOGLE
			),
			yandex: accounts.some(
				account => account.provider === AccountProvider.YANDEX
			)
		}

		return status
	}

	public async connect(
		provider: AllowedProvider,
		code: string,
		userId: string
	) {
		const external = await this.oauthService
			.findService(provider)
			.getUserByCode(code)
		const providerEnum = this.providerMap[provider]

		const existingAccount =
			await this.prismaService.externalAccount.findUnique({
				where: {
					providerAccountId: external.id
				}
			})

		if (existingAccount) {
			throw new BadRequestException(
				'Этот аккаунт уже привязан к другому пользователю'
			)
		}

		// const sameEmailAccount =
		// 	await this.prismaService.externalAccount.findFirst({
		// 		where: {
		// 			provider: providerEnum,
		// 			user: {
		// 				email: external.email
		// 			}
		// 		}
		// 	})

		// if (sameEmailAccount) {
		// 	throw new BadRequestException(
		// 		`Аккаунт с этой почтой уже привязан через ${provider}`
		// 	)
		// }

		await this.prismaService.externalAccount.create({
			data: {
				provider: providerEnum,
				providerAccountId: external.id,
				refreshToken: external.refreshToken,
				accessToken: external.accessToken,
				expiry: external.expiry,
				user: {
					connect: {
						id: userId
					}
				}
			}
		})

		return true
	}

	public async login(
		provider: AllowedProvider,
		code: string,
		ip: string,
		userAgent: string
	) {
		const external = await this.oauthService
			.findService(provider)
			.getUserByCode(code)
		const providerEnum = this.providerMap[provider]

		const account = await this.prismaService.externalAccount.findUnique({
			where: {
				providerAccountId: external.id
			},
			include: {
				user: true
			}
		})

		let user: User | null = account?.user ?? null

		if (!user) {
			user = await this.prismaService.user.findUnique({
				where: {
					email: external.email
				}
			})

			if (user) {
				const alreadyLinked =
					await this.prismaService.externalAccount.findFirst({
						where: {
							provider: providerEnum,
							userId: user.id
						}
					})

				if (!alreadyLinked) {
					await this.prismaService.externalAccount.create({
						data: {
							provider: providerEnum,
							providerAccountId: external.id,
							refreshToken: external.refreshToken,
							accessToken: external.accessToken,
							expiry: external.expiry,
							user: {
								connect: {
									id: user.id
								}
							}
						}
					})
				}
			} else {
				const token = randomBytes(64).toString('hex')

				user = await this.prismaService.user.create({
					data: {
						displayName: external.name,
						email: external.email,
						avatar: external.avatar,
						preferences: {
							theme: 'presetGpnDefault',
							isOnboardingCompleted: false,
							timezone: 'Europe/Moscow'
						},
						emailVerification: {
							create: {
								status: EmailVerificationStatus.VERIFIED,
								token,
								expiry: null
							}
						},
						externalAccounts: {
							create: {
								provider: providerEnum,
								providerAccountId: external.id,
								refreshToken: external.refreshToken,
								accessToken: external.accessToken,
								expiry: external.expiry
							}
						}
					}
				})

				// Post-registration setup for social signup
				await this.postRegistration.setupNewUser(user, {
					displayName: external.name
				})
			}
		}

		await this.prismaService.user.update({
			where: { id: user.id },
			data: { lastLoginAt: new Date() }
		})

		const session = await this.redisService.createSession(
			user,
			ip,
			userAgent
		)

		return session
	}

	public async unlink(provider: AllowedProvider, user: User) {
		const providerMapping: Record<AllowedProvider, AccountProvider> = {
			google: AccountProvider.GOOGLE,
			yandex: AccountProvider.YANDEX
		}

		const account = await this.prismaService.externalAccount.findUnique({
			where: {
				userId_provider: {
					userId: user.id,
					provider: providerMapping[provider]
				}
			}
		})

		if (!account) throw new NotFoundException('External account not found')

		await this.prismaService.externalAccount.delete({
			where: {
				userId_provider: {
					userId: user.id,
					provider: providerMapping[provider]
				}
			}
		})

		return true
	}
}
