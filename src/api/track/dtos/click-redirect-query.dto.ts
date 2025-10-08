import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator'

export class ClickRedirectQueryDto {
	@ApiProperty({
		description: 'ID лог-записи EmailLog',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@IsUUID()
	l: string

	@ApiProperty({
		description: 'URL для редиректа (http/https)',
		example: 'https://example.com/path?utm=1'
	})
	@IsString()
	@MaxLength(2048)
	@IsUrl(
		{ protocols: ['http', 'https'] },
		{ message: 'u must be a URL with http/https' }
	)
	u: string

	@ApiPropertyOptional({
		description: 'HMAC-подпись (если включена)',
		example: 'ab12cd…'
	})
	@IsOptional()
	@IsString()
	s?: string
}
