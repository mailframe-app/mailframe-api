import { Injectable } from '@nestjs/common'

import { FolderTreeResponseDto } from '@/api/storage/dtos'
import { PrismaService } from '@/core/prisma/prisma.service'
import { User } from '@/generated/client'

@Injectable()
export class GetFolderTreeUsecase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(user: User): Promise<FolderTreeResponseDto[]> {
		const allFolders = await this.prisma.storageFolder.findMany({
			where: { userId: user.id },
			select: {
				id: true,
				name: true,
				parentId: true
			}
		})

		return this.buildTree(allFolders, null)
	}

	private buildTree(
		folders: Array<{ id: string; name: string; parentId: string | null }>,
		parentId: string | null
	): FolderTreeResponseDto[] {
		const tree: FolderTreeResponseDto[] = []

		for (const folder of folders) {
			if (folder.parentId === parentId) {
				const children = this.buildTree(folders, folder.id)
				const node = new FolderTreeResponseDto(
					folder.id,
					folder.name,
					children
				)
				tree.push(node)
			}
		}

		return tree
	}
}
