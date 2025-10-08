import { ApiProperty } from '@nestjs/swagger'

export class DeleteFieldResponseDto {
	@ApiProperty({
		description: 'Статус операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Сообщение о результате',
		example: 'Поле "Статус клиента" успешно удалено'
	})
	message: string

	@ApiProperty({
		description: 'ID удаленного поля',
		example: 'clx1234567890abcdef'
	})
	deletedFieldId: string
}
