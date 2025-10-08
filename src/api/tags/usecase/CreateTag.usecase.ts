import { ConflictException, Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { CreateTagDto, TagResponseDto } from '../dtos'
import { generateUniqueSlug } from '../utils'

@Injectable()
export class CreateTagUseCase {
	constructor(private readonly prisma: PrismaService) {}

	async execute(dto: CreateTagDto, userId: string): Promise<TagResponseDto> {
		const { name, type } = dto

		const existingTag = await this.prisma.templateTag.findFirst({
			where: { name, userId }
		})

		if (existingTag) {
			throw new ConflictException('Тег с таким именем уже существует')
		}

		const slug = await generateUniqueSlug(this.prisma, name, userId)

		const newTag = await this.prisma.templateTag.create({
			data: { name, slug, userId, type }
		})

		return {
			id: newTag.id,
			name: newTag.name,
			slug: newTag.slug,
			usageCount: 0,
			type: newTag.type as 'template' | 'block'
		}
	}
}
