import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsUUID } from 'class-validator'

export class BulkRestoreDto {
	@ApiProperty({
		description: 'Массив ID контактов для восстановления из корзины',
		type: [String],
		example: [
			'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
			'b2c3d4e5-f6a1-7890-abcd-ef1234567890'
		]
	})
	@IsArray()
	@IsUUID('4', { each: true, message: 'Каждый ID контакта должен быть UUID' })
	contactIds: string[]
}
