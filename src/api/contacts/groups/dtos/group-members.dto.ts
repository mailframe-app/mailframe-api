import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsString } from 'class-validator'

export class GroupMembersDto {
	@ApiProperty({
		description: 'Массив идентификаторов контактов',
		example: [
			'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
			'b2c3d4e5-f6a1-7890-abcd-ef1234567890'
		],
		type: [String]
	})
	@IsArray()
	@IsString({ each: true })
	contactIds: string[]
}

export class GroupMembershipResponseDto {
	@ApiProperty({
		description: 'Успешность операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Количество добавленных контактов',
		example: 5,
		required: false
	})
	added?: number

	@ApiProperty({
		description: 'Количество удаленных контактов',
		example: 3,
		required: false
	})
	removed?: number

	@ApiProperty({
		description: 'Количество контактов, с которыми произошла ошибка',
		example: 1,
		required: false
	})
	failed?: number

	@ApiProperty({
		description: 'Идентификаторы контактов, с которыми произошла ошибка',
		example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
		required: false,
		type: [String]
	})
	failedIds?: string[]

	@ApiProperty({
		description: 'Сообщения об ошибках',
		example: [
			'Контакт с ID a1b2c3d4-e5f6-7890-abcd-ef1234567890 не найден'
		],
		required: false,
		type: [String]
	})
	errors?: string[]
}
