import { ApiProperty } from '@nestjs/swagger'

export class SuccessResponse {
	@ApiProperty({
		description: 'Статус операции',
		example: 'success'
	})
	status: string

	@ApiProperty({
		description: 'Сообщение о результате операции',
		example: 'Операция успешно выполнена'
	})
	message: string
}
