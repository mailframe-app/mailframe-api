import {
	CampaignsSortBy,
	CampaignStatusFilter,
	SortOrder
} from '../dtos/list-campaigns-query.dto'

/**
 * Типы для фильтрации кампаний
 */

export type CampaignWhereClause = {
	userId: string
	status?: CampaignStatusFilter | { in: CampaignStatusFilter[] }
	name?: {
		contains: string
		mode: 'insensitive' | 'default'
	}
	createdAt?: {
		gte?: Date
		lte?: Date
	}
}

export type CampaignOrderByClause = {
	[key in CampaignsSortBy]?: SortOrder
}

export type CampaignSelectClause = {
	id: boolean
	name: boolean
	status: boolean
	subject: boolean
	scheduledAt: boolean
	sentAt: boolean
	createdAt: boolean
	updatedAt: boolean
	analytics?: {
		select: {
			recipientsCount: boolean
			sentCount: boolean
			opensCount: boolean
			clicksCount: boolean
		}
	}
	contactGroup?: {
		select: {
			id: boolean
			name: boolean
		}
	}
	[key: string]: any
}

export type CampaignListResult = {
	id: string
	name: string
	status: string
	subject: string | null
	scheduledAt: Date | null
	sentAt: Date | null
	createdAt: Date
	updatedAt: Date
	analytics?: {
		recipientsCount: number
		sentCount: number
		opensCount: number
		clicksCount: number
	} | null
	contactGroup?: {
		id: string
		name: string
	} | null
}
