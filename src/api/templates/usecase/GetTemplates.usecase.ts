import { Inject, Injectable } from '@nestjs/common'
import { ConfigType } from '@nestjs/config'

import { PrismaService } from '@/core/prisma/prisma.service'
import s3Config from '@/core/storage/config/s3.config'
import { getPublicUrl } from '@/core/storage/utils'
import { EmailTemplate, Prisma, StorageFile } from '@/generated/client'

import {
	GetTemplatesQueryDto,
	GetTemplatesResponseDto,
	TemplateListItemDto
} from '../dtos'

type TemplateWithDetails = EmailTemplate & {
	preview: StorageFile | null
	tags: { id: string; name: string; slug: string }[]
}

@Injectable()
export class GetTemplatesUseCase {
	constructor(
		private readonly prisma: PrismaService,
		@Inject(s3Config.KEY)
		private readonly s3Configuration: ConfigType<typeof s3Config>
	) {}

	async execute(
		userId: string,
		query: GetTemplatesQueryDto
	): Promise<GetTemplatesResponseDto> {
		const {
			tab = 'my',
			tags,
			search,
			sortBy = 'createdAt',
			sortOrder = 'desc'
		} = query

		// 1. Получаем ID избранных шаблонов пользователя
		const favoriteTemplateIds = await this.getFavoriteTemplateIds(userId)

		// 2. Строим условия фильтрации
		const commonConditions = this.buildFilterConditions(
			tags,
			search,
			userId
		)

		const orderBy = { [sortBy]: sortOrder }
		const include = {
			tags: true,
			preview: true
		}

		// 3. Получаем шаблоны в зависимости от вкладки
		let templatesRaw: TemplateWithDetails[]

		if (tab === 'my') {
			// Пользовательские шаблоны
			templatesRaw = (await this.prisma.emailTemplate.findMany({
				where: {
					userId,
					isSystem: false,
					AND: commonConditions
				},
				include,
				orderBy
			})) as TemplateWithDetails[]
		} else {
			// Системные шаблоны (библиотека)
			templatesRaw = (await this.prisma.emailTemplate.findMany({
				where: {
					isSystem: true,
					AND: commonConditions
				},
				include,
				orderBy
			})) as TemplateWithDetails[]
		}

		// 4. Маппим все шаблоны
		const allTemplates = templatesRaw.map(template =>
			this.mapToListItem(template, favoriteTemplateIds)
		)

		// 5. Разделяем на избранные и обычные
		const favoriteTemplates: TemplateListItemDto[] = []
		const templates: TemplateListItemDto[] = []

		allTemplates.forEach(template => {
			if (template.isFavorite) {
				favoriteTemplates.push(template)
			} else {
				templates.push(template)
			}
		})

		return {
			favoriteTemplates,
			templates
		}
	}

	private async getFavoriteTemplateIds(userId: string): Promise<string[]> {
		const favorites = await this.prisma.favorite.findMany({
			where: {
				userId,
				templateId: { not: null }
			},
			select: { templateId: true }
		})

		return favorites.map(f => f.templateId).filter(Boolean)
	}

	private buildFilterConditions(
		tags: string[] | undefined,
		search: string | undefined,
		userId: string
	): Prisma.EmailTemplateWhereInput[] {
		const conditions: Prisma.EmailTemplateWhereInput[] = []

		if (tags && tags.length > 0) {
			conditions.push({
				tags: {
					some: {
						slug: { in: tags },
						OR: [{ userId }, { userId: null }]
					}
				}
			})
		}

		if (search) {
			conditions.push({
				name: {
					contains: search,
					mode: 'insensitive'
				}
			})
		}

		return conditions
	}

	private mapToListItem(
		template: TemplateWithDetails,
		favoriteTemplateIds: string[]
	): TemplateListItemDto {
		return {
			id: template.id,
			name: template.name,
			isSystem: template.isSystem,
			previewUrl: template.preview
				? getPublicUrl(
						this.s3Configuration.bucketName,
						template.preview.storageKey,
						{
							endpoint: this.s3Configuration.endpoint,
							publicEndpoint: this.s3Configuration.publicEndpoint,
							region: this.s3Configuration.region
						}
					)
				: null,
			tags: template.tags.map(tag => ({
				id: tag.id,
				name: tag.name,
				slug: tag.slug
			})),
			isFavorite: favoriteTemplateIds.includes(template.id),
			createdAt: template.createdAt,
			updatedAt: template.updatedAt
		}
	}
}
