import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	FileTypeValidator,
	Get,
	HttpCode,
	HttpStatus,
	MaxFileSizeValidator,
	Param,
	ParseFilePipe,
	Patch,
	Post,
	Query,
	UploadedFile,
	UseInterceptors,
	ValidationPipe
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { FileInterceptor } from '@nestjs/platform-express'
import {
	ApiBody,
	ApiConsumes,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

// Импорт утилиты
import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import {
	FileResponseDto,
	GetStorageItemsDto,
	MoveFileDto,
	PaginatedResponseDto,
	StorageStatsResponseDto,
	ToggleFavoriteDto,
	UpdateFileDto,
	UploadFileDto
} from '../../dtos'
import {
	DeleteFileUsecase,
	GetFilesUsecase,
	GetStorageStatsUsecase,
	MoveFileUsecase,
	RenameFileUsecase,
	ToggleFavoriteUsecase,
	UploadFileUsecase
} from '../../usecase/file'
import { mapToFileResponse } from '../../utils/file-mapper.util'

const ALLOWED_MIME_TYPES = [
	'image/jpeg',
	'image/png',
	'image/gif',
	'image/webp',
	'application/pdf',
	'application/msword',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'application/vnd.ms-excel',
	'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	'application/zip',
	'application/vnd.rar'
]

const fileValidationRegex = new RegExp(
	`^(${ALLOWED_MIME_TYPES.join('|').replace(/\//g, '\\/')})$`
)

@ApiTags('Файловый менеджер / Файлы')
@Controller('storage/files')
export class FileController {
	private readonly s3Config: {
		region: string
		endpoint?: string
		publicEndpoint?: string
		bucketName: string
	}

	constructor(
		private readonly configService: ConfigService,
		private readonly uploadFileUsecase: UploadFileUsecase,
		private readonly renameFileUsecase: RenameFileUsecase,
		private readonly moveFileUsecase: MoveFileUsecase,
		private readonly toggleFavoriteUsecase: ToggleFavoriteUsecase,
		private readonly deleteFileUsecase: DeleteFileUsecase,
		private readonly getFilesUsecase: GetFilesUsecase,
		private readonly getStorageStatsUsecase: GetStorageStatsUsecase
	) {
		this.s3Config = this.configService.get('s3')
	}

	@Post('upload')
	@UseInterceptors(FileInterceptor('file'))
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: 'Загрузить новый файл',
		description: `
**Назначение:** Загружает новый файл в хранилище с автоматической обработкой.

**Процесс:**
1. Загрузка файла в указанную папку или корень
2. Автоматическая генерация превью для изображений
3. Извлечение метаданных

**Ограничения:**
- Максимальный размер: 20 МБ
- Поддерживаемые типы: изображения, PDF, документы, архивы
- Имя файла должно быть уникальным в папке

**Требования:**
- Файл в multipart/form-data
- Опционально: ID папки для загрузки
`
	})
	@ApiConsumes('multipart/form-data')
	@ApiBody({ type: UploadFileDto })
	@ApiCreatedResponse({ type: FileResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async uploadFile(
		@Authorized() user: User,
		@UploadedFile(
			new ParseFilePipe({
				validators: [
					new MaxFileSizeValidator({
						maxSize: 20 * 1024 * 1024, // 20 MB
						message:
							'Размер файла не должен превышать 20 МБ. Пожалуйста, выберите файл меньшего размера.'
					}),
					new FileTypeValidator({
						fileType: fileValidationRegex
					})
				],
				exceptionFactory: error => {
					if (error.includes('expected type is')) {
						return new BadRequestException(
							'Неверный тип файла. Разрешены: изображения, PDF, документы Word или таблицы Excel, архив.'
						)
					}
					return new BadRequestException(error)
				}
			})
		)
		file: Express.Multer.File,
		@Body(ValidationPipe) payload: UploadFileDto
	): Promise<FileResponseDto> {
		const newFile = await this.uploadFileUsecase.execute(
			file,
			user.id,
			payload
		)
		return mapToFileResponse(newFile, this.s3Config)
	}

	@Patch(':fileId/rename')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Переименовать файл',
		description: `
**Назначение:** Изменяет имя существующего файла.

**Ограничения:**
- Новое имя должно быть уникальным в папке
- Можно переименовывать только свои файлы

**Результат:**
- Обновленная информация о файле
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла для переименования' })
	@ApiBody({ type: UpdateFileDto })
	@ApiOkResponse({ type: FileResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async renameFile(
		@Authorized() user: User,
		@Param('fileId') fileId: string,
		@Body(ValidationPipe) payload: UpdateFileDto
	): Promise<FileResponseDto> {
		const updatedFile = await this.renameFileUsecase.execute(
			user.id,
			fileId,
			payload
		)
		return mapToFileResponse(updatedFile, this.s3Config)
	}

	@Patch(':fileId/move')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Переместить файл',
		description: `
**Назначение:** Перемещает файл в другую папку или в корень.

**Возможности:**
- Перемещение в любую папку пользователя
- Перемещение в корневую директорию

**Ограничения:**
- Имя файла должно быть уникальным в целевой папке
- Можно перемещать только свои файлы
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла для перемещения' })
	@ApiBody({ type: MoveFileDto })
	@ApiOkResponse({ type: FileResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async moveFile(
		@Authorized() user: User,
		@Param('fileId') fileId: string,
		@Body(ValidationPipe) payload: MoveFileDto
	): Promise<FileResponseDto> {
		const movedFile = await this.moveFileUsecase.execute(
			user.id,
			fileId,
			payload
		)
		return mapToFileResponse(movedFile, this.s3Config)
	}

	@Patch(':fileId/favorite')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Добавить/удалить файл из избранного',
		description: `
**Назначение:** Изменяет статус "избранное" для файла.

**Использование:**
- true - добавить в избранное
- false - удалить из избранного

**Результат:**
- Обновленная информация о файле с новым статусом
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла' })
	@ApiBody({ type: ToggleFavoriteDto })
	@ApiOkResponse({ type: FileResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async toggleFavorite(
		@Authorized() user: User,
		@Param('fileId') fileId: string,
		@Body(ValidationPipe) payload: ToggleFavoriteDto
	): Promise<FileResponseDto> {
		const updatedFile = await this.toggleFavoriteUsecase.execute(
			user.id,
			fileId,
			payload
		)
		return mapToFileResponse(updatedFile, this.s3Config)
	}

	@Delete(':fileId')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Удалить файл (в корзину)',
		description: `
**Назначение:** Перемещает файл в корзину для возможного восстановления.

**Результат:**
- Файл перемещается в корзину
- Файл скрывается из обычных списков
- Возможно восстановление через корзину

**Примечание:**
- Для окончательного удаления используйте эндпоинты корзины
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла для удаления' })
	@ApiNoContentResponse()
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async deleteFile(
		@Authorized() user: User,
		@Param('fileId') fileId: string
	): Promise<void> {
		await this.deleteFileUsecase.execute(user.id, fileId)
	}

	@Get()
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Получить список файлов',
		description: `
**Назначение:** Возвращает список файлов с фильтрацией и пагинацией.

**Фильтры:**
- По папке (parentId)
- По названию (search)
- Только избранные (onlyFavorites)
- По типу файла (mimeType)

**Сортировка:**
- По названию, дате создания или размеру
- По возрастанию или убыванию

**Результат:**
- Список файлов с метаданными и URL
- Информация о пагинации
`
	})
	@ApiQuery({ name: 'parentId', required: false, description: 'ID папки' })
	@ApiQuery({
		name: 'search',
		required: false,
		description: 'Поисковый запрос'
	})
	@ApiQuery({
		name: 'onlyFavorites',
		required: false,
		type: Boolean,
		description: 'Только избранные'
	})
	@ApiQuery({
		name: 'mimeType',
		required: false,
		description: 'Фильтр по типу MIME'
	})
	@ApiQuery({
		name: 'sortBy',
		required: false,
		enum: ['name', 'createdAt', 'size'],
		description: 'Поле для сортировки'
	})
	@ApiQuery({
		name: 'sortOrder',
		required: false,
		enum: ['asc', 'desc'],
		description: 'Порядок сортировки'
	})
	@ApiQuery({
		name: 'page',
		required: false,
		type: Number,
		description: 'Номер страницы'
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		type: Number,
		description: 'Количество элементов на странице'
	})
	@ApiOkResponse({
		type: PaginatedResponseDto,
		description: 'Список файлов с пагинацией'
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getFiles(
		@Authorized() user: User,
		@Query() params: GetStorageItemsDto
	): Promise<PaginatedResponseDto<FileResponseDto>> {
		const result = await this.getFilesUsecase.execute(user.id, params)
		return {
			data: result.items.map(file =>
				mapToFileResponse(file, this.s3Config)
			),
			meta: result.pagination
		}
	}

	@Get('stats')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Получить статистику хранилища',
		description: `
**Назначение:** Возвращает общую статистику по хранилищу пользователя.

**Данные:**
- Общий размер всех файлов
- Количество файлов
- Количество папок

**Примечание:**
- Статистика не включает файлы в корзине
`
	})
	@ApiOkResponse({ type: StorageStatsResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getStorageStats(
		@Authorized() user: User
	): Promise<StorageStatsResponseDto> {
		return this.getStorageStatsUsecase.execute(user.id)
	}
}
