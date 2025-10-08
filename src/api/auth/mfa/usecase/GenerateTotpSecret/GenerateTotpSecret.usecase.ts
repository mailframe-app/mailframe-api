import { Injectable } from '@nestjs/common'
import { randomBytes } from 'crypto'
import { encode } from 'hi-base32'
import { TOTP } from 'otpauth'
import * as QRCode from 'qrcode'

import { PrismaService } from '@/core/prisma/prisma.service'
import { TotpStatus, type User } from '@/generated/client'

import { TotpGenerateSecretResponse } from '../../dtos'

@Injectable()
export class GenerateTotpSecretUsecase {
	public constructor(private readonly prismaService: PrismaService) {}

	public async execute(user: User): Promise<TotpGenerateSecretResponse> {
		let mfa = await this.prismaService.multiFactorAuthentication.findUnique(
			{
				where: {
					userId: user.id
				},
				include: {
					totp: true
				}
			}
		)

		if (!mfa) {
			mfa = await this.prismaService.multiFactorAuthentication.create({
				data: {
					userId: user.id
				},
				include: {
					totp: true
				}
			})
		}

		const secret = encode(randomBytes(15))
			.replace(/=/g, '')
			.substring(0, 24)

		const totp = new TOTP({
			issuer: 'MailFrame',
			label: `${user.email}`,
			algorithm: 'SHA1',
			digits: 6,
			secret
		})

		const otpauthUrl = totp.toString()
		const qrCodeUrl = await QRCode.toDataURL(otpauthUrl)

		if (mfa.totp) {
			await this.prismaService.totp.update({
				where: {
					id: mfa.totp.id
				},
				data: {
					secret,
					status: TotpStatus.PENDING
				}
			})
		} else {
			await this.prismaService.totp.create({
				data: {
					secret,
					status: TotpStatus.PENDING,
					mfa: {
						connect: {
							id: mfa.id
						}
					}
				}
			})
		}

		return { qrCodeUrl, secret }
	}
}
