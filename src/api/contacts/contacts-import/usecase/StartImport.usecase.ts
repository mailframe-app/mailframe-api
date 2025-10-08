import { InjectQueue } from '@nestjs/bullmq'
import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactImportStatus } from '@/generated/client'

import { StartImportDto } from '../dtos/start-import.dto'

@Injectable()
export class StartImportUsecase {
	constructor(
		private readonly prisma: PrismaService,
		@InjectQueue('import-jobs') private readonly importQueue: Queue,
		private readonly logger: PinoLogger
	) {}

	async execute(userId: string, importId: string, data: StartImportDto) {
		const emailMappingExists = Object.values(data.mapping).some(
			m => m.fieldKey === 'email'
		)
		if (!emailMappingExists) {
			throw new BadRequestException(
				'Поле email является обязательным для сопоставления.'
			)
		}

		if (data.groupId && data.createNewGroup) {
			throw new BadRequestException(
				'Нельзя одновременно указывать существующую и новую группу.'
			)
		}

		const importRecord = await this.prisma.contactImport.findFirst({
			where: { id: importId, userId }
		})
		if (!importRecord) {
			throw new NotFoundException('Сессия импорта не найдена.')
		}

		if (importRecord.status !== ContactImportStatus.PROCESSING) {
			throw new BadRequestException(
				`Неверный статус сессии импорта: ${importRecord.status}. Ожидался: ${ContactImportStatus.PROCESSING}`
			)
		}

		await this.prisma.contactImport.update({
			where: { id: importId },
			data: {
				// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
				mapping: data.mapping as any,
				// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
				importOptions: {
					createNewFields: data.createNewFields,
					groupId: data.groupId,
					createNewGroup: data.createNewGroup,
					updateStrategy: data.updateStrategy,
					restoreSoftDeleted: data.restoreSoftDeleted,
					groupMode: data.groupMode,
					ignoreEmptyValues: data.ignoreEmptyValues,
					valueMerge: data.valueMerge
				} as any,
				status: ContactImportStatus.QUEUED
			}
		})

		const job = await this.importQueue.add(
			'process-file',
			{ importId },
			{
				jobId: `import-${importId}`,
				removeOnComplete: true,
				removeOnFail: { age: 24 * 3600 }
			}
		)

		this.logger.info({ importId, jobId: job.id }, 'Import job queued')

		return {
			message: 'Импорт поставлен в очередь на выполнение.',
			importId
		}
	}
}
