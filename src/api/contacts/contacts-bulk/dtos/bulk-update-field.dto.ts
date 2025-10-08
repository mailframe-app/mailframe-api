import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsNotEmpty, IsString, IsUUID } from 'class-validator'

export class BulkUpdateFieldDto {
	@ApiProperty({
		description: 'Массив ID контактов для обновления',
		type: [String],
		example: [
			'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
			'b2c3d4e5-f6a1-7890-abcd-ef1234567890'
		]
	})
	@IsArray()
	@IsUUID('4', { each: true, message: 'Каждый ID контакта должен быть UUID' })
	contactIds: string[]

	@ApiProperty({
		description: 'Ключ поля, которое нужно обновить',
		example: 'city'
	})
	@IsString()
	@IsNotEmpty()
	fieldKey: string

	@ApiProperty({
		description: 'Новое значение для этого поля',
		example: 'Москва'
	})
	@IsString()
	value: string
}
