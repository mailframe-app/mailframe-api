import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, IsUUID } from 'class-validator'

export class UnsubscribeQueryDto {
	@ApiProperty({
		description: 'ID лог-записи EmailLog',
		example: '550e8400-e29b-41d4-a716-446655440000'
	})
	@IsUUID()
	l: string

	@ApiPropertyOptional({ description: 'HMAC-подпись (если включена)' })
	@IsOptional()
	@IsString()
	s?: string
}
