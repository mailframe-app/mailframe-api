import { ApiProperty } from '@nestjs/swagger'
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator'

export class BulkDeleteGroupsDto {
	@ApiProperty({
		description: 'Массив идентификаторов групп для удаления',
		example: [
			'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
			'b2c3d4e5-f6a1-7890-abcd-ef1234567890'
		],
		type: [String]
	})
	@IsArray()
	@IsString({ each: true })
	groupIds: string[]
}

export class MergeGroupsDto {
	@ApiProperty({
		description: 'Массив идентификаторов исходных групп',
		example: [
			'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
			'b2c3d4e5-f6a1-7890-abcd-ef1234567890'
		],
		type: [String]
	})
	@IsArray()
	@IsString({ each: true })
	sourceGroupIds: string[]

	@ApiProperty({
		description: 'Идентификатор целевой группы',
		example: 'c3d4e5f6-a1b2-7890-abcd-ef1234567890'
	})
	@IsString()
	targetGroupId: string

	@ApiProperty({
		description: 'Удалять ли исходные группы после объединения',
		example: true,
		default: true
	})
	@IsBoolean()
	@IsOptional()
	deleteSourceGroups: boolean = true
}

export class BulkOperationResponseDto {
	@ApiProperty({
		description: 'Успешность операции',
		example: true
	})
	success: boolean

	@ApiProperty({
		description: 'Количество обработанных групп',
		example: 2
	})
	processed: number

	@ApiProperty({
		description: 'Количество групп, с которыми произошла ошибка',
		example: 1
	})
	failed: number

	@ApiProperty({
		description: 'Идентификаторы групп, с которыми произошла ошибка',
		example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
		required: false,
		type: [String]
	})
	failedIds?: string[]

	@ApiProperty({
		description: 'Сообщения об ошибках',
		example: [
			'Группа с ID a1b2c3d4-e5f6-7890-abcd-ef1234567890 не найдена'
		],
		required: false,
		type: [String]
	})
	errors?: string[]
}
