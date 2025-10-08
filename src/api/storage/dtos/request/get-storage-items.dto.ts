import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsBoolean,
	IsIn,
	IsNumber,
	IsOptional,
	IsString,
	IsUUID,
	Max,
	Min
} from 'class-validator'

export class GetStorageItemsDto {
	@ApiProperty({
		description: 'ID папки (null для корневой)',
		required: false
	})
	@IsOptional()
	@IsUUID()
	parentId?: string

	@ApiProperty({
		description: 'Поисковый запрос',
		required: false
	})
	@IsOptional()
	@IsString()
	search?: string

	@ApiProperty({
		description: 'Тип файла (например, "image" или "application/pdf")',
		required: false
	})
	@IsOptional()
	@IsString()
	mimeType?: string

	@ApiProperty({
		description: 'Только избранные файлы',
		required: false,
		default: false
	})
	@IsOptional()
	@Transform(({ value }) => value === 'true')
	@IsBoolean()
	onlyFavorites?: boolean

	@ApiProperty({
		description: 'Номер страницы',
		required: false,
		default: 1
	})
	@IsOptional()
	@Transform(({ value }) => parseInt(value))
	@IsNumber()
	@Min(1)
	page?: number = 1

	@ApiProperty({
		description: 'Количество элементов на странице',
		required: false,
		default: 20
	})
	@IsOptional()
	@Transform(({ value }) => parseInt(value))
	@IsNumber()
	@Min(1)
	@Max(100)
	limit?: number = 20

	@ApiProperty({
		description: 'Поле для сортировки',
		required: false,
		default: 'createdAt',
		enum: ['name', 'createdAt', 'size']
	})
	@IsOptional()
	@IsString()
	sortBy?: string = 'createdAt'

	@ApiProperty({
		description: 'Порядок сортировки',
		required: false,
		default: 'desc',
		enum: ['asc', 'desc']
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder?: 'asc' | 'desc' = 'desc'
}
