import { ApiProperty } from '@nestjs/swagger'

class PaginationMetaDto {
	@ApiProperty({
		description: 'Общее количество элементов',
		example: 100
	})
	total: number

	@ApiProperty({
		description: 'Текущая страница',
		example: 1
	})
	page: number

	@ApiProperty({
		description: 'Количество элементов на странице',
		example: 20
	})
	limit: number

	@ApiProperty({
		description: 'Общее количество страниц',
		example: 5
	})
	totalPages: number
}
export class PaginatedResponseDto<T> {
	@ApiProperty({
		description: 'Массив данных',
		isArray: true
	})
	data: T[]

	@ApiProperty({
		description: 'Мета-информация пагинации',
		type: PaginationMetaDto
	})
	meta: PaginationMetaDto
}
