import {
	BadRequestException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactImportStatus } from '@/generated/client'

import { CancelImportResponseDto } from '../dtos'

@Injectable()
export class CancelImportUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		importId: string
	): Promise<CancelImportResponseDto> {
		const importRecord = await this.prisma.contactImport.findFirst({
			where: { id: importId, userId }
		})

		if (!importRecord) {
			throw new NotFoundException('Сессия импорта не найдена.')
		}

		const cancellableStatuses: ContactImportStatus[] = [
			ContactImportStatus.QUEUED,
			ContactImportStatus.PROCESSING
		]

		if (!cancellableStatuses.includes(importRecord.status)) {
			throw new BadRequestException(
				`Нельзя отменить импорт в статусе: ${importRecord.status}.`
			)
		}

		await this.prisma.contactImport.update({
			where: { id: importId },
			data: { status: ContactImportStatus.CANCELLED }
		})

		return {
			success: true,
			message: 'Запрос на отмену импорта принят.'
		}
	}
}
