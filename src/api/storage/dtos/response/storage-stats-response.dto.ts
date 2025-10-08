import { ApiProperty } from '@nestjs/swagger'

export class StorageStatsResponseDto {
	@ApiProperty({
		description: 'Общий размер файлов в байтах',
		example: 1024000
	})
	totalSize: number

	@ApiProperty({
		description: 'Общее количество файлов',
		example: 100
	})
	totalFiles: number

	@ApiProperty({
		description: 'Общее количество папок',
		example: 10
	})
	totalFolders: number
}
