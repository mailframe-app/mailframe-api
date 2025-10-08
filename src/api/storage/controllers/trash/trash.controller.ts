import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Post,
	Query,
	ValidationPipe
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
	ApiBody,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiResponse,
	ApiSecurity,
	ApiTags
} from '@nestjs/swagger'

import { COMMON_RESPONSES } from '@/core/constants/swagger'
import { Authorization, Authorized } from '@/core/decorators'
import { User } from '@/generated/client'

import {
	FileResponseDto,
	GetStorageItemsDto,
	PaginatedResponseDto,
	RestoreFileDto
} from '../../dtos'
import {
	EmptyTrashUsecase,
	GetTrashedFilesUsecase,
	PermanentDeleteFileUsecase,
	RestoreFileUsecase
} from '../../usecase/trash'
import { mapToFileResponse } from '../../utils/file-mapper.util'

@ApiTags('Файловый менеджер / Корзина')
@Controller('storage/trash')
export class TrashController {
	private readonly s3Config: {
		region: string
		endpoint?: string
		publicEndpoint?: string
		bucketName: string
	}

	constructor(
		private readonly configService: ConfigService,
		private readonly getTrashedFilesUsecase: GetTrashedFilesUsecase,
		private readonly restoreFileUsecase: RestoreFileUsecase,
		private readonly permanentDeleteFileUsecase: PermanentDeleteFileUsecase,
		private readonly emptyTrashUsecase: EmptyTrashUsecase
	) {
		this.s3Config = this.configService.get('s3')
	}

	@Get()
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Получить список файлов в корзине',
		description: `
**Назначение:** Возвращает список файлов, находящихся в корзине.

**Фильтры:**
- По названию (search)

**Сортировка:**
- По названию, дате создания или размеру
- По умолчанию: по дате удаления (новые сначала)

**Результат:**
- Список удаленных файлов с пагинацией
- Файлы доступны для восстановления или окончательного удаления
`
	})
	@ApiQuery({
		name: 'search',
		required: false,
		description: 'Поисковый запрос'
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
		description: 'Список файлов в корзине с пагинацией'
	})
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async getTrashedFiles(
		@Authorized() user: User,
		@Query() params: GetStorageItemsDto
	): Promise<PaginatedResponseDto<FileResponseDto>> {
		const result = await this.getTrashedFilesUsecase.execute(
			user.id,
			params
		)
		return {
			data: result.items.map(file =>
				mapToFileResponse(file, this.s3Config)
			),
			meta: result.pagination
		}
	}

	@Post(':fileId/restore')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: 'Восстановить файл из корзины',
		description: `
**Назначение:** Восстанавливает удаленный файл из корзины.

**Возможности:**
- Восстановление в исходную папку
- Восстановление в другую папку
- Восстановление в корень

**Ограничения:**
- Имя файла должно быть уникальным в целевой папке
- Можно восстанавливать только свои файлы

**Результат:**
- Файл становится доступным в обычных списках
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла для восстановления' })
	@ApiBody({ type: RestoreFileDto })
	@ApiOkResponse({ type: FileResponseDto })
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async restoreFile(
		@Authorized() user: User,
		@Param('fileId') fileId: string,
		@Body(ValidationPipe) payload: RestoreFileDto
	): Promise<FileResponseDto> {
		const restoredFile = await this.restoreFileUsecase.execute(
			user.id,
			fileId,
			payload
		)
		return mapToFileResponse(restoredFile, this.s3Config)
	}

	@Delete(':fileId')
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Окончательно удалить файл из корзины',
		description: `
**Назначение:** Безвозвратно удаляет файл из корзины.

**Что происходит:**
- Файл удаляется из базы данных
- Физический файл удаляется из хранилища
- Превью и миниатюры также удаляются

**Важно:**
- Операция необратима
- Восстановить файл будет невозможно
`
	})
	@ApiParam({ name: 'fileId', description: 'ID файла для удаления' })
	@ApiNoContentResponse()
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async permanentDeleteFile(
		@Authorized() user: User,
		@Param('fileId') fileId: string
	): Promise<void> {
		await this.permanentDeleteFileUsecase.execute(user.id, fileId)
	}

	@Delete()
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({
		summary: 'Очистить корзину (удалить все файлы)',
		description: `
**Назначение:** Безвозвратно удаляет все файлы из корзины.

**Что происходит:**
- Все файлы в корзине удаляются из базы данных
- Все физические файлы удаляются из хранилища
- Операция выполняется асинхронно

**Важно:**
- Операция необратима
- Восстановить файлы будет невозможно
`
	})
	@ApiNoContentResponse()
	@ApiResponse(COMMON_RESPONSES.UNAUTHORIZED)
	@ApiSecurity('X-Session-Token')
	@Authorization()
	async emptyTrash(@Authorized() user: User): Promise<void> {
		await this.emptyTrashUsecase.execute(user.id)
	}
}
