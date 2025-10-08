import {
	DeleteObjectsCommand,
	ListObjectsV2Command,
	S3Client
} from '@aws-sdk/client-s3'
import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import s3Config from './config/s3.config'

@Injectable()
export class OrphanedFilesCleanupService {
	private readonly s3Client: S3Client
	private readonly bucketName: string

	constructor(
		private readonly logger: PinoLogger,
		private readonly prisma: PrismaService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {
		this.bucketName = this.s3Configuration.bucketName
		this.s3Client = new S3Client({
			region: this.s3Configuration.region,
			credentials: {
				accessKeyId: this.s3Configuration.accessKeyId,
				secretAccessKey: this.s3Configuration.secretAccessKey
			},
			endpoint: this.s3Configuration.endpoint,
			forcePathStyle: this.s3Configuration.forcePathStyle
		})
	}

	private async getAllS3Keys(): Promise<Set<string>> {
		const keys = new Set<string>()
		let ContinuationToken: string | undefined = undefined

		do {
			const command = new ListObjectsV2Command({
				Bucket: this.bucketName,
				ContinuationToken
			})
			const response = await this.s3Client.send(command)
			response.Contents?.forEach(item => {
				if (item.Key) {
					keys.add(item.Key)
				}
			})
			ContinuationToken = response.NextContinuationToken
		} while (ContinuationToken)

		return keys
	}

	private async getAllDatabaseKeys(): Promise<Set<string>> {
		const storageFiles = await this.prisma.storageFile.findMany({
			select: {
				storageKey: true,
				thumbnailKey: true
			}
		})

		const keys = new Set<string>()

		storageFiles.forEach(file => {
			keys.add(file.storageKey)
			if (file.thumbnailKey) {
				keys.add(file.thumbnailKey)
			}
		})

		return keys
	}

	@Cron(CronExpression.EVERY_WEEK)
	async cleanupOrphanedFiles() {
		this.logger.info('Starting orphaned files cleanup...')
		try {
			const s3Keys = await this.getAllS3Keys()
			const dbKeys = await this.getAllDatabaseKeys()

			const orphanedKeys: { Key: string }[] = []
			s3Keys.forEach(s3Key => {
				if (!dbKeys.has(s3Key)) {
					orphanedKeys.push({ Key: s3Key })
				}
			})

			if (orphanedKeys.length === 0) {
				this.logger.info('No orphaned files found. Cleanup complete.')
				return
			}

			this.logger.warn(
				{ count: orphanedKeys.length },
				`Found ${orphanedKeys.length} orphaned files to delete.`
			)

			// S3 DeleteObjectsCommand can take up to 1000 keys at a time
			const chunkSize = 1000
			for (let i = 0; i < orphanedKeys.length; i += chunkSize) {
				const chunk = orphanedKeys.slice(i, i + chunkSize)
				const deleteCommand = new DeleteObjectsCommand({
					Bucket: this.bucketName,
					Delete: {
						Objects: chunk
					}
				})
				await this.s3Client.send(deleteCommand)
				this.logger.info(
					`Deleted a chunk of ${chunk.length} orphaned files.`
				)
			}

			this.logger.info('Orphaned files cleanup finished successfully.')
		} catch (e) {
			const error = e instanceof Error ? e : new Error(String(e))
			this.logger.error(
				{ err: error },
				'An error occurred during orphaned files cleanup.'
			)
		}
	}
}
