import { ApiProperty } from '@nestjs/swagger'

export class EmailVerificationResponse {
	@ApiProperty({
		description: 'Успешно ли отправлено письмо',
		example: true
	})
	public success: boolean

	@ApiProperty({
		description: 'Сообщение',
		example: 'Письмо для подтверждения отправлено. Проверьте вашу почту.'
	})
	public message: string
}

export class VerifyEmailResponse {
	@ApiProperty({
		description: 'Успешно ли подтверждена почта',
		example: true
	})
	public success: boolean

	@ApiProperty({
		description: 'Сообщение',
		example: 'Почта успешно подтверждена'
	})
	public message: string
}
