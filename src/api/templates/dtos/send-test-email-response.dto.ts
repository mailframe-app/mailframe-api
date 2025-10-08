import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class SendTestEmailResponseDto {
	@ApiProperty({
		description: 'Статус успешности отправки письма',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате отправки',
		example: 'Тестовое письмо успешно отправлено'
	})
	message: string

	@ApiPropertyOptional({
		description: 'Время отправки письма',
		example: '2025-01-24T10:30:00Z'
	})
	sentAt?: Date
}
