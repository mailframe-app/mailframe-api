import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsUUID } from 'class-validator'

export class BulkUpdateGroupsDto {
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
		description: 'Массив ID групп для добавления/удаления',
		type: [String],
		example: [
			'c3d4e5f6-a1b2-7890-abcd-ef1234567890',
			'd4e5f6a1-b2c3-7890-abcd-ef1234567890'
		]
	})
	@IsArray()
	@IsUUID('4', { each: true, message: 'Каждый ID группы должен быть UUID' })
	groupIds: string[]
}
