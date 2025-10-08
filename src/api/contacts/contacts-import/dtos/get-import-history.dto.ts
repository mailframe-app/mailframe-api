import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'

import { ContactImportStatus } from '@/generated/client'

export class PaginationDto {
	@ApiProperty()
	page: number

	@ApiProperty()
	limit: number

	@ApiProperty()
	total: number

	@ApiProperty()
	totalPages: number
}

export class GetImportHistoryQueryDto {
	@ApiPropertyOptional({
		description: 'Номер страницы',
		default: 1,
		type: Number
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page? = 1

	@ApiPropertyOptional({
		description: 'Количество записей на странице',
		default: 25,
		type: Number
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit? = 25
}

export class ImportHistoryItemDto {
	@ApiProperty({ description: 'ID сессии импорта' })
	id: string

	@ApiProperty({ description: 'Имя загруженного файла' })
	fileName: string

	@ApiProperty({ enum: ContactImportStatus, description: 'Статус импорта' })
	status: ContactImportStatus

	@ApiProperty({ description: 'Всего записей в файле' })
	totalRecords: number

	@ApiProperty({ description: 'Успешно импортировано' })
	successRecords: number

	@ApiProperty({ description: 'Не удалось импортировать' })
	failedRecords: number

	@ApiProperty({
		description: 'Список ошибок (если есть)',
		type: [String],
		nullable: true
	})
	errors: string[] | null

	@ApiProperty({ description: 'Дата начала импорта' })
	createdAt: Date

	@ApiProperty({ description: 'Дата последнего обновления статуса' })
	updatedAt: Date
}

export class GetImportHistoryResponseDto {
	@ApiProperty({ type: [ImportHistoryItemDto] })
	items: ImportHistoryItemDto[]

	@ApiProperty()
	pagination: PaginationDto
}
