import { InternalServerErrorException, NotFoundException } from '@nestjs/common'

export class S3UploadException extends InternalServerErrorException {
	constructor(message = 'Ошибка загрузки файла в S3/MinIO') {
		super(message)
	}
}

export class S3DeleteException extends InternalServerErrorException {
	constructor(message = 'Ошибка удаления файла из S3/MinIO') {
		super(message)
	}
}

export class S3CopyException extends InternalServerErrorException {
	constructor(message = 'Ошибка копирования файла в S3/MinIO') {
		super(message)
	}
}

export class S3DownloadException extends InternalServerErrorException {
	constructor(message = 'Ошибка скачивания файла из S3/MinIO') {
		super(message)
	}
}

export class S3NotFoundException extends NotFoundException {
	constructor(message = 'Файл не найден в S3/MinIO') {
		super(message)
	}
}
