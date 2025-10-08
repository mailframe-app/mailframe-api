import { PaginationDto } from '.'
import { ApiProperty } from '@nestjs/swagger'

export class TrashedContactListItemDto {
	@ApiProperty({ description: 'ID контакта' })
	id: string

	@ApiProperty({ description: 'Email контакта' })
	email: string

	@ApiProperty({ description: 'Дата удаления' })
	deletedAt: Date
}

export class GetTrashedContactsResponseDto {
	@ApiProperty({ type: [TrashedContactListItemDto] })
	contacts: TrashedContactListItemDto[]

	@ApiProperty()
	pagination: PaginationDto
}

export class RestoreContactResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Контакт успешно восстановлен' })
	message: string

	@ApiProperty({
		description: 'ID восстановленного контакта',
		example: 'e63d6fef-3a2a-4c0e-99b2-2d48c5dc1d6b'
	})
	restoredContactId: string
}

export class PermanentDeleteResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Контакт окончательно удален' })
	message: string
}
