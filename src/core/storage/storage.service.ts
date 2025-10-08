import {
	DeleteObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
	S3Client
} from '@aws-sdk/client-s3'
import {
	Inject,
	Injectable,
	InternalServerErrorException,
	NotFoundException
} from '@nestjs/common'
import { ConfigType } from '@nestjs/config'
import { randomUUID } from 'crypto'
import { PinoLogger } from 'nestjs-pino'

import s3Config from './config/s3.config'
import { ERROR_MESSAGES } from './constants'
import {
	S3DeleteException,
	S3DownloadException,
	S3NotFoundException,
	S3UploadException
} from './exceptions'
import { getContentTypeByFilename, getPublicUrl } from './utils'

@Injectable()
export class StorageService {
	private readonly s3Client: S3Client
	private readonly bucketName: string
	private readonly region: string
	private readonly endpoint?: string
	private readonly publicEndpoint?: string

	constructor(
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>,
		private readonly logger: PinoLogger
	) {
		this.bucketName = this.s3Configuration.bucketName
		this.region = this.s3Configuration.region
		this.endpoint = this.s3Configuration.endpoint
		this.publicEndpoint = this.s3Configuration.publicEndpoint

		if (
			!this.region ||
			!this.bucketName ||
			!this.s3Configuration.accessKeyId ||
			!this.s3Configuration.secretAccessKey
		) {
			this.logger.fatal(
				'❌ Critical S3 configuration parameters (region, bucketName, accessKeyId, secretAccessKey) are missing after configuration loading!'
			)
			throw new InternalServerErrorException(
				'❌ S3 configuration is critically incomplete after loading.'
			)
		}

		/* eslint-disable @typescript-eslint/no-unsafe-assignment */
		this.s3Client = new S3Client({
			region: this.region,
			credentials: {
				accessKeyId: this.s3Configuration.accessKeyId,
				secretAccessKey: this.s3Configuration.secretAccessKey
			},
			endpoint: this.endpoint,
			forcePathStyle: this.s3Configuration.forcePathStyle
		})
		this.logger.info(
			'✅ StorageService initialized and S3 client configured using typed configuration.'
		)
	}

	/**
	 * Загружает файл в S3/MinIO и возвращает публичный URL
	 * @param file - файл из multer
	 * @param folder - папка для загрузки (опционально)
	 * @returns публичный URL загруженного файла
	 * @throws S3UploadException
	 */
	async uploadFile(
		file: Express.Multer.File,
		folder?: string
	): Promise<{ key: string; url: string }> {
		try {
			const parts = file.originalname.split('.')
			if (parts.length < 2) {
				throw new S3UploadException(
					ERROR_MESSAGES.COULD_NOT_DETERMINE_FILE_EXTENSION
				)
			}
			const fileExtension = parts.pop()
			const fileName = `${folder ? `${folder}/` : ''}${randomUUID()}.${fileExtension}`

			const contentType =
				file.mimetype ||
				getContentTypeByFilename(file.originalname) ||
				'application/octet-stream'

			const command = new PutObjectCommand({
				Bucket: this.bucketName,
				Key: fileName,
				Body: file.buffer,
				ContentType: contentType,
				ACL: 'public-read'
			})

			await this.s3Client.send(command)

			const publicUrl = getPublicUrl(this.bucketName, fileName, {
				endpoint: this.endpoint,
				publicEndpoint: this.publicEndpoint,
				region: this.region
			})
			this.logger.debug(
				{ url: publicUrl, key: fileName },
				'File uploaded successfully. Returning public URL.'
			)
			return { key: fileName, url: publicUrl }
		} catch (error) {
			this.logger.error(
				{
					originalname: file.originalname,
					folder,
					error: error.message,
					errorStack: error.stack
				},
				'Failed to upload file.'
			)
			if (error instanceof S3UploadException) {
				throw error
			}
			throw new S3UploadException(
				`${ERROR_MESSAGES.FAILED_TO_UPLOAD_FILE}: ${error.message}`
			)
		}
	}

	async uploadFileBuffer(
		buffer: Buffer,
		key: string,
		contentType: string
	): Promise<{ key: string; url: string }> {
		try {
			const command = new PutObjectCommand({
				Bucket: this.bucketName,
				Key: key,
				Body: buffer,
				ContentType: contentType,
				ACL: 'public-read'
			})

			await this.s3Client.send(command)

			const publicUrl = getPublicUrl(this.bucketName, key, {
				endpoint: this.endpoint,
				publicEndpoint: this.publicEndpoint,
				region: this.region
			})

			this.logger.debug(
				{ key, url: publicUrl },
				'Buffer uploaded successfully. Returning key and url.'
			)
			return { key, url: publicUrl }
		} catch (error) {
			this.logger.error(
				{
					key,
					error: error.message,
					errorStack: error.stack
				},
				'Failed to upload buffer.'
			)
			throw new S3UploadException(
				`${ERROR_MESSAGES.FAILED_TO_UPLOAD_FILE}: ${error.message}`
			)
		}
	}

	async downloadFile(key: string): Promise<Buffer> {
		try {
			const command = new GetObjectCommand({
				Bucket: this.bucketName,
				Key: key
			})
			const { Body } = await this.s3Client.send(command)

			if (!Body) {
				throw new S3DownloadException('Empty response body from S3')
			}

			const streamToBuffer = (stream): Promise<Buffer> =>
				new Promise((resolve, reject) => {
					const chunks: Buffer[] = []
					stream.on('data', chunk => chunks.push(chunk))
					stream.on('error', reject)
					stream.on('end', () => resolve(Buffer.concat(chunks)))
				})

			return await streamToBuffer(Body)
		} catch (error) {
			this.logger.error(
				{ key, error: error.message },
				'Failed to download file from S3.'
			)
			if (error.name === 'NoSuchKey') {
				throw new S3NotFoundException(`File not found with key: ${key}`)
			}
			throw new S3DownloadException(
				`Could not download file: ${error.message}`
			)
		}
	}

	/**
	 * Удаляет файл по S3-ключу
	 * @param key - S3 ключ файла
	 * @throws S3NotFoundException, S3DeleteException
	 */
	async deleteFile(key: string): Promise<void> {
		if (!key || key.trim() === '') {
			this.logger.warn('Attempted to delete a file with an empty key.')
			throw new S3NotFoundException('File key cannot be empty.')
		}

		if (!(await this.fileExists(key))) {
			this.logger.warn({ key }, 'File not found in S3 for deletion.')
			throw new NotFoundException(`File not found with key: ${key}`)
		}

		try {
			const command = new DeleteObjectCommand({
				Bucket: this.bucketName,
				Key: key
			})
			await this.s3Client.send(command)
			this.logger.info(
				{ key, bucketName: this.bucketName },
				'Successfully deleted file from S3.'
			)
		} catch (error) {
			this.logger.error(
				{ key, bucketName: this.bucketName, error: error.message },
				'Failed to delete file from S3.'
			)
			if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
				throw new S3NotFoundException(`File not found with key: ${key}`)
			}
			throw new S3DeleteException(
				`Could not delete file: ${error.message}`
			)
		}
	}

	/**
	 * Проверяет существование файла по ключу
	 * @param key - S3 ключ файла
	 * @returns true если файл существует, иначе false
	 */
	async fileExists(key: string): Promise<boolean> {
		try {
			const command = new HeadObjectCommand({
				Bucket: this.bucketName,
				Key: key
			})

			await this.s3Client.send(command)
			this.logger.debug(
				{ key, bucketName: this.bucketName },
				'File exists check successful (file found).'
			)
			return true
		} catch (error) {
			if (
				error.name === 'NotFound' ||
				error.name === 'NoSuchKey' ||
				(error.$metadata && error.$metadata.httpStatusCode === 404)
			) {
				this.logger.debug(
					{ key, bucketName: this.bucketName },
					'File exists check successful (file not found).'
				)
				return false
			}
			this.logger.error(
				{ key, bucketName: this.bucketName, error: error.message },
				'Error checking file existence in S3.'
			)
			throw new InternalServerErrorException(
				`Error checking file existence for key: ${key}`
			)
		}
	}
}
