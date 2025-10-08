import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'
import { Prisma } from '@/generated/client'

import {
	GetImportHistoryQueryDto,
	GetImportHistoryResponseDto,
	ImportHistoryItemDto
} from '../dtos'

@Injectable()
export class GetImportHistoryUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(
		userId: string,
		query: GetImportHistoryQueryDto
	): Promise<GetImportHistoryResponseDto> {
		const { page = 1, limit = 25 } = query

		const where: Prisma.ContactImportWhereInput = {
			userId
		}

		const [imports, total] = await this.prisma.$transaction([
			this.prisma.contactImport.findMany({
				where,
				orderBy: {
					createdAt: 'desc'
				},
				skip: (page - 1) * limit,
				take: limit
			}),
			this.prisma.contactImport.count({ where })
		])

		const items: ImportHistoryItemDto[] = imports.map(i => {
			const rawErrors = i.errors
			let finalErrors: any[] | null = null

			if (Array.isArray(rawErrors)) {
				finalErrors = rawErrors
			} else if (
				rawErrors &&
				typeof rawErrors === 'object' &&
				'push' in rawErrors &&
				Array.isArray((rawErrors as any).push)
			) {
				finalErrors = (rawErrors as { push: any[] }).push
			} else if (rawErrors) {
				finalErrors = [rawErrors]
			}

			return {
				id: i.id,
				fileName: i.fileName,
				status: i.status,
				totalRecords: i.totalRecords,
				successRecords: i.successRecords,
				failedRecords: i.failedRecords,
				errors: finalErrors,
				createdAt: i.createdAt,
				updatedAt: i.updatedAt
			}
		})

		return {
			items,
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit)
			}
		}
	}
}
