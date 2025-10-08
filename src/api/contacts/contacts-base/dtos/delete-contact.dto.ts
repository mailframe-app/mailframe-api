import { ApiProperty } from '@nestjs/swagger'

export class DeleteContactResponseDto {
	@ApiProperty({ example: true })
	success: boolean

	@ApiProperty({ example: 'Контакт успешно удален' })
	message: string
}
