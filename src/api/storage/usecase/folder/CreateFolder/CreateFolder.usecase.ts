import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { CreateFolderDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class CreateFolderUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(userId: string, payload: CreateFolderDto) {
		if (payload.parentId) {
			const parentFolder = await this.prisma.storageFolder.findFirst({
				where: {
					id: payload.parentId,
					userId
				}
			})

			if (!parentFolder) {
				throw new NotFoundException('Родительская папка не найдена')
			}
		}

		const existingFolderWithSameName =
			await this.prisma.storageFolder.findFirst({
				where: {
					name: payload.name,
					parentId: payload.parentId,
					userId
				}
			})

		if (existingFolderWithSameName) {
			throw new ConflictException(
				'Папка с таким именем уже существует в этом расположении.'
			)
		}

		const folder = await this.prisma.storageFolder.create({
			data: {
				name: payload.name,
				userId,
				parentId: payload.parentId
			}
		})
		return folder
	}
}
