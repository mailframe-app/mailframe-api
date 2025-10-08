import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { ContactDataDto } from '@/api/contacts/contacts-bulk/dtos'
import { BulkUpsertContactsUsecase } from '@/api/contacts/contacts-bulk/usecase/BulkUpsertContacts.usecase'
import { PrismaService } from '@/core/prisma/prisma.service'
import { StorageService } from '@/core/storage/storage.service'
import { ContactImportStatus } from '@/generated/client'
import { FileParsingService } from '@/libs/file-parsing/file-parsing.service'

type Mapping = Record<string, { fieldKey: string }>

@Processor('import-jobs')
@Injectable()
export class ImportProcessor extends WorkerHost {
	private readonly BATCH_SIZE = 100

	constructor(
		private readonly logger: PinoLogger,
		private readonly prisma: PrismaService,
		private readonly storageService: StorageService,
		private readonly bulkUpsertContactsUsecase: BulkUpsertContactsUsecase,
		private readonly fileParsingService: FileParsingService
	) {
		super()
	}

	async process(job: Job<{ importId: string }, any, string>): Promise<void> {
		if (job.name !== 'process-file') return
		const { importId } = job.data
		this.logger.info({ importId }, 'Starting import processing job.')

		const importRecord = await this.prisma.contactImport.findUnique({
			where: { id: importId }
		})
		if (!importRecord) {
			this.logger.error({ importId }, 'Import record not found.')
			return
		}

		try {
			await this.prisma.contactImport.update({
				where: { id: importId },
				data: { status: ContactImportStatus.PROCESSING }
			})

			const fileBuffer = await this.storageService.downloadFile(
				importRecord.s3FileKey
			)
			const contactsData: Record<string, string>[] =
				await this.fileParsingService.getData(
					fileBuffer,
					importRecord.fileName.endsWith('.csv')
						? 'text/csv'
						: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				)

			await this.prisma.contactImport.update({
				where: { id: importId },
				data: { totalRecords: contactsData.length }
			})

			let totalProcessed = 0
			let totalFailed = 0
			const allErrors: { message: string; rowData: any }[] = []

			for (let i = 0; i < contactsData.length; i += this.BATCH_SIZE) {
				const batchNumber = i / this.BATCH_SIZE
				const batch = contactsData
					.slice(i, i + this.BATCH_SIZE)
					.map(row =>
						this.mapRowToContact(
							row,
							importRecord.mapping as Mapping
						)
					)

				const result = await this.bulkUpsertContactsUsecase.execute(
					importRecord.userId,
					{
						contacts: batch,
						...(importRecord.importOptions as any),
						mapping: importRecord.mapping as any
					}
				)
				totalProcessed += result.processed + result.skipped
				totalFailed += result.failed
				if (result.errors?.length) {
					allErrors.push(...result.errors)
				}

				await this.prisma.contactImport.update({
					where: { id: importId },
					data: {
						successRecords: totalProcessed,
						failedRecords: totalFailed
					}
				})

				const currentImportState =
					await this.prisma.contactImport.findUnique({
						where: { id: importId },
						select: { status: true }
					})
				if (
					currentImportState?.status === ContactImportStatus.CANCELLED
				) {
					this.logger.warn(
						{ importId },
						'Import was cancelled by user.'
					)
					return
				}
			}

			const finalStatus =
				totalFailed > 0
					? ContactImportStatus.FAILED
					: ContactImportStatus.COMPLETED

			await this.prisma.contactImport.update({
				where: { id: importId },
				data: {
					status: finalStatus,
					successRecords: totalProcessed,
					failedRecords: totalFailed,
					errors: totalFailed > 0 ? (allErrors as any) : undefined
				}
			})

			this.logger.info({ importId }, 'Import completed successfully.')
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : 'Unknown error'
			this.logger.error(
				{ importId, error: errorMessage },
				'Import failed.'
			)
			await this.prisma.contactImport.update({
				where: { id: importId },
				data: {
					status: ContactImportStatus.FAILED,
					errors: [{ message: errorMessage }] as any
				}
			})
		} finally {
			const finalState = await this.prisma.contactImport.findUnique({
				where: { id: importId },
				select: { status: true }
			})
			if (finalState?.status !== ContactImportStatus.CANCELLED) {
				await this.storageService.deleteFile(importRecord.s3FileKey)
				this.logger.info(
					{ importId, s3FileKey: importRecord.s3FileKey },
					'Import file deleted from storage.'
				)
			}
		}
	}

	private mapRowToContact(
		row: Record<string, string>,
		mapping: Mapping
	): ContactDataDto {
		const contactFields: { fieldKey: string; value: string }[] = []
		let email = ''

		const normalizeHeader = (str: string) =>
			str.trim().toLowerCase().replace(/\s+/g, ' ')

		const normalizedRow = new Map<string, string>()
		for (const key in row) {
			normalizedRow.set(normalizeHeader(key), row[key])
		}

		for (const header in mapping) {
			const mappingItem = mapping[header] as any
			const fieldKey =
				mappingItem?.fieldKey || mappingItem?.createNewField?.key
			const value = normalizedRow.get(normalizeHeader(header))

			if (fieldKey && value) {
				if (fieldKey === 'email') email = value.toString()
				contactFields.push({ fieldKey, value: value.toString() })
			}
		}
		return { email, fields: contactFields }
	}
}
