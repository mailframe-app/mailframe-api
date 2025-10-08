import { ApiProperty } from '@nestjs/swagger'

export class CancelImportResponseDto {
	@ApiProperty({
		example: true,
		description: 'Результат операции отмены'
	})
	success: boolean

	@ApiProperty({
		example: 'Импорт успешно отменен',
		description: 'Сообщение о результате'
	})
	message: string
}
