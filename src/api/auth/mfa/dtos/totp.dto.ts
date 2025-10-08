import { ApiProperty } from '@nestjs/swagger'

export class TotpGenerateSecretResponse {
	@ApiProperty({
		description: 'QR-код для настройки TOTP',
		example: 'data:image/png;base64,...'
	})
	public qrCodeUrl: string

	@ApiProperty({
		description: 'Секретный ключ TOTP для генерации одноразовых паролей',
		example: 'JBSWY3DPEHPK3PXP'
	})
	public secret: string
}
