import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
	IsEmail,
	IsNotEmpty,
	IsObject,
	IsOptional,
	IsString
} from 'class-validator'

export class SendTestEmailDto {
	@ApiProperty({
		example: 'test@example.com',
		description: 'Email адрес получателя тестового письма'
	})
	@IsEmail()
	@IsNotEmpty()
	recipientEmail: string

	@ApiPropertyOptional({
		example: 'Тестовая тема письма',
		description: 'Тема тестового письма (опционально)'
	})
	@IsOptional()
	@IsString()
	subject?: string

	@ApiPropertyOptional({
		example: {
			'{{username}}': 'Иван Иванов',
			'{{email}}': 'test@example.com',
			'{{company}}': 'ООО Тест'
		},
		description: 'Тестовые значения для замены переменных в шаблоне'
	})
	@IsOptional()
	@IsObject()
	testVariables?: Record<string, string>
}
