import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean, IsOptional, IsString } from 'class-validator'

export class CloneGroupDto {
	@ApiProperty({
		description: 'Новое название для клонированной группы',
		example: 'Копия группы Клиенты',
		required: false
	})
	@IsString()
	@IsOptional()
	newName?: string

	@ApiProperty({
		description: 'Копировать ли участников группы',
		example: true,
		default: true
	})
	@IsBoolean()
	includeMembers: boolean = true
}

export class CloneGroupResponseDto {
	@ApiProperty({
		description: 'Успешность операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Идентификатор новой группы',
		example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
	})
	newGroupId: string

	@ApiProperty({
		description: 'Название новой группы',
		example: 'Копия группы Клиенты'
	})
	newGroupName: string

	@ApiProperty({
		description: 'Количество скопированных контактов',
		example: 42
	})
	contactsCopied: number
}
