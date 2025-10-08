import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

import { ContactStatus } from '@/generated/client'

export class GetContactsQueryDto {
	@ApiPropertyOptional({
		description: 'Номер страницы',
		default: 1,
		minimum: 1
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number = 1

	@ApiPropertyOptional({
		description: 'Количество на странице',
		default: 25,
		minimum: 1,
		maximum: 100
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number = 25

	@ApiPropertyOptional({
		description: 'Глобальный поиск по email или значениям полей'
	})
	@IsOptional()
	@IsString()
	search?: string

	@ApiPropertyOptional({
		description: 'Поле для сортировки',
		default: 'createdAt'
	})
	@IsOptional()
	@IsString()
	sortBy?: string = 'createdAt'

	@ApiPropertyOptional({
		description: 'Порядок сортировки',
		enum: ['asc', 'desc'],
		default: 'desc'
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder?: 'asc' | 'desc' = 'desc'

	@ApiPropertyOptional({
		description: 'Фильтр по ID группы контактов'
	})
	@IsOptional()
	@IsString()
	groupId?: string

	@ApiPropertyOptional({
		description:
			'Фильтры по полям в формате JSON. Пример: {"city":["Москва"],"status":["ACTIVE"]}'
	})
	@IsOptional()
	@IsString()
	filters?: string
}

export class ContactListItemDto {
	@ApiProperty({ description: 'ID контакта' })
	id: string

	@ApiProperty({ description: 'Email контакта' })
	email: string

	@ApiProperty({ description: 'Статус контакта', enum: ContactStatus })
	status: ContactStatus;

	[key: string]: any
}

export class PaginationDto {
	@ApiProperty({ description: 'Текущая страница' })
	page: number

	@ApiProperty({ description: 'Элементов на странице' })
	limit: number

	@ApiProperty({ description: 'Всего элементов' })
	total: number

	@ApiProperty({ description: 'Всего страниц' })
	totalPages: number
}

export class GetContactsResponseDto {
	@ApiProperty({
		description: 'Список контактов',
		type: [ContactListItemDto],
		// Для Swagger, чтобы он понял динамические поля
		additionalProperties: true
	})
	contacts: ContactListItemDto[]

	@ApiProperty()
	pagination: PaginationDto
}
