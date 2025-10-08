import { ApiProperty } from '@nestjs/swagger'
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator'

import { IsUserName } from '@/core/decorators'

export class UpdateInfoDto {
	@ApiProperty({
		description: 'Отображаемое имя пользователя',
		example: 'Иван Иванов',
		required: false
	})
	@IsOptional()
	@IsString()
	@MaxLength(50)
	@IsUserName()
	displayName?: string

	@ApiProperty({
		description: 'Город пользователя',
		example: 'Москва',
		required: false
	})
	@IsOptional()
	@IsString()
	@MaxLength(50)
	city?: string

	@ApiProperty({
		description: 'Организация пользователя',
		example: 'ООО "Рога и копыта"',
		required: false
	})
	@IsOptional()
	@IsString()
	@MaxLength(100)
	organization?: string

	@ApiProperty({
		description: 'Дата рождения пользователя',
		example: '1990-01-01',
		required: false
	})
	@IsOptional()
	@IsDateString()
	birthDate?: string

	@ApiProperty({
		description: 'Часовой пояс пользователя',
		example: 'Europe/Moscow',
		required: false
	})
	@IsOptional()
	@IsString()
	@MaxLength(255)
	timezone?: string
}
