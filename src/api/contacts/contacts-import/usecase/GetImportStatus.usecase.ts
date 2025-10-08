import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { ContactImport } from '@/generated/client'

@Injectable()
export class GetImportStatusUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, importId: string): Promise<ContactImport> {
		const importRecord = await this.prisma.contactImport.findFirst({
			where: { id: importId, userId }
		})

		if (!importRecord) {
			throw new NotFoundException('Сессия импорта не найдена.')
		}

		return importRecord
	}
}
