import { ApiProperty } from '@nestjs/swagger'

export class ContactsBulkOperationResponseDto {
	@ApiProperty({
		description: 'Успешность операции в целом',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Количество успешно обработанных контактов',
		example: 5
	})
	processed: number

	@ApiProperty({
		description: 'Количество контактов, с которыми произошла ошибка',
		example: 1
	})
	failed: number

	@ApiProperty({
		description: 'Массив ошибок, если они были',
		example: ['Контакт с ID x-y-z не найден'],
		required: false,
		type: [String]
	})
	errors?: string[]
}
