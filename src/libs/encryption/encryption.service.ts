import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'
import { PinoLogger } from 'nestjs-pino'

@Injectable()
export class EncryptionService {
	private readonly algorithm = 'aes-256-cbc'
	private readonly key: Buffer

	constructor(
		private readonly configService: ConfigService,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(EncryptionService.name)

		const secretKeyBase64 =
			this.configService.getOrThrow<string>('ENCRYPTION_KEY')

		this.logger.debug('Decoding ENCRYPTION_KEY from base64...')
		const keyBuffer = Buffer.from(secretKeyBase64, 'base64')

		if (keyBuffer.length !== 32) {
			this.logger.error(
				{ keyLength: keyBuffer.length },
				'ENCRYPTION_KEY (after base64 decoding) must be 32 bytes long for AES-256. Received %d bytes.',
				keyBuffer.length
			)
			throw new Error(
				'Invalid ENCRYPTION_KEY length after base64 decoding. Must be 32 bytes for AES-256.'
			)
		}

		this.key = keyBuffer
		this.logger.info(
			'EncryptionService initialized successfully with a 32-byte key.'
		)
	}

	encrypt(text: string): string {
		const iv = crypto.randomBytes(16)
		const cipher = crypto.createCipheriv(this.algorithm, this.key, iv)
		const encrypted = Buffer.concat([
			cipher.update(text, 'utf8'),
			cipher.final()
		])
		return `${iv.toString('hex')}:${encrypted.toString('hex')}`
	}

	decrypt(text: string): string {
		const parts = text.split(':')
		if (parts.length !== 2) {
			this.logger.error(
				{ encryptedText: text },
				'Invalid encrypted text format. Expected iv_hex:encrypted_hex.'
			)
			throw new Error('Invalid encrypted text format.')
		}
		const iv = Buffer.from(parts[0], 'hex')
		const encryptedText = Buffer.from(parts[1], 'hex')
		const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv)
		const decrypted = Buffer.concat([
			decipher.update(encryptedText),
			decipher.final()
		])
		return decrypted.toString('utf8')
	}
}
