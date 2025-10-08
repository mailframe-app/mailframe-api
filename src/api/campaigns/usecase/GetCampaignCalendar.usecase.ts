import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

import { GetCampaignCalendarQueryDto } from '../dtos/get-campaign-calendar-query.dto'
import { CalendarRepository } from '../repositories/calendar.repository'
import { CampaignErrorHandler } from '../utils/error-handler.util'

export type CalendarEventType =
	| 'scheduled'
	| 'sending'
	| 'queued'
	| 'sent'
	| 'canceled'
	| 'draft'

export interface CalendarEventItem {
	id: string
	title: string
	status: string
	eventType: CalendarEventType
	at: Date
}

export interface CalendarSummaryBucket {
	dateKey: string
	scheduledCount: number
	sendingCount: number
	sentCount: number
	canceledCount: number
	total: number
}

interface CalendarCampaignResult {
	id: string
	name: string
	status: string
	scheduledAt: Date | null
	sentAt: Date | null
	updatedAt: Date | null
}

@Injectable()
export class GetCampaignCalendarUseCase {
	constructor(
		private readonly prisma: PrismaService,
		private readonly errorHandler: CampaignErrorHandler,
		private readonly calendarRepository: CalendarRepository
	) {}

	public async execute(
		userId: string,
		query: GetCampaignCalendarQueryDto
	): Promise<
		| { total: number; items: CalendarEventItem[] }
		| { buckets: CalendarSummaryBucket[] }
	> {
		try {
			const from = new Date(query.from)
			const to = new Date(query.to)
			if (
				Number.isNaN(from.getTime()) ||
				Number.isNaN(to.getTime()) ||
				from > to
			) {
				throw new Error('Некорректный интервал from/to')
			}

			const defaultStatuses = ['SCHEDULED', 'SENDING', 'SENT'] as const
			const statuses = (
				query.statuses && query.statuses.length > 0
					? query.statuses
					: defaultStatuses
			) as string[]

			// Построение условия WHERE для запроса
			const whereClause = this.calendarRepository.buildWhereClause(
				userId,
				statuses,
				from,
				to,
				query
			)

			// Для events добавляем пагинацию
			if ((query.view ?? 'events') === 'events') {
				// Получаем количество записей
				const total = await this.calendarRepository.count(whereClause)

				// Получаем данные с пагинацией
				const rows = await this.calendarRepository.findManyForCalendar(
					whereClause,
					query.offset ?? 0,
					query.limit ?? 1000
				)

				// Преобразуем и фильтруем результаты
				const items = this.mapToCalendarEvents(rows, from, to)

				return { total, items }
			}

			// summary view - без пагинации
			const rows =
				await this.calendarRepository.findManyForCalendar(whereClause)

			// Преобразуем результаты и группируем по датам
			const events = this.mapToCalendarEvents(rows, from, to)
			const buckets = this.buildBuckets(events, query.groupBy ?? 'day')

			return { buckets }
		} catch (error) {
			return this.errorHandler.handleGetError(error, {
				userId,
				query: {
					from: query.from,
					to: query.to,
					view: query.view
				}
			})
		}
	}

	/**
	 * Преобразует результаты запроса в события календаря
	 */
	private mapToCalendarEvents(
		rows: CalendarCampaignResult[],
		from: Date,
		to: Date
	): CalendarEventItem[] {
		return rows
			.map(r => ({
				id: r.id,
				title: r.name,
				status: r.status,
				eventType: this.mapEventType(r.status),
				at: this.resolveEventDate(
					r.status,
					r.scheduledAt,
					r.sentAt,
					r.updatedAt
				)
			}))
			.filter(e => e.at >= from && e.at <= to)
			.sort((a, b) => a.at.getTime() - b.at.getTime())
	}

	private mapEventType(status: string): CalendarEventType {
		switch (status) {
			case 'SCHEDULED':
				return 'scheduled'
			case 'SENDING':
				return 'sending'
			case 'QUEUED':
				return 'queued'
			case 'SENT':
				return 'sent'
			case 'CANCELED':
				return 'canceled'
			default:
				return 'draft'
		}
	}

	private resolveEventDate(
		status: string,
		scheduledAt: Date | null,
		sentAt: Date | null,
		updatedAt: Date | null
	): Date {
		switch (status) {
			case 'SCHEDULED':
				return scheduledAt || updatedAt || new Date(0)
			case 'SENT':
				return sentAt || updatedAt || new Date(0)
			case 'QUEUED':
			case 'SENDING':
			case 'CANCELED':
			case 'DRAFT':
			default:
				return updatedAt || new Date(0)
		}
	}

	private buildBuckets(
		events: CalendarEventItem[],
		groupBy: 'day' | 'week' | 'month'
	): CalendarSummaryBucket[] {
		const map = new Map<string, CalendarSummaryBucket>()
		for (const e of events) {
			const key = this.makeDateKey(e.at, groupBy)
			let b = map.get(key)
			if (!b) {
				b = {
					dateKey: key,
					scheduledCount: 0,
					sendingCount: 0,
					sentCount: 0,
					canceledCount: 0,
					total: 0
				}
				map.set(key, b)
			}
			b.total += 1
			switch (e.eventType) {
				case 'scheduled':
					b.scheduledCount += 1
					break
				case 'sending':
					b.sendingCount += 1
					break
				case 'queued':
					b.sendingCount += 1
					break
				case 'sent':
					b.sentCount += 1
					break
				case 'canceled':
					b.canceledCount += 1
					break
			}
		}
		return Array.from(map.values()).sort((a, b) =>
			a.dateKey.localeCompare(b.dateKey)
		)
	}

	private makeDateKey(date: Date, groupBy: 'day' | 'week' | 'month'): string {
		const d = new Date(
			Date.UTC(
				date.getUTCFullYear(),
				date.getUTCMonth(),
				date.getUTCDate()
			)
		)
		if (groupBy === 'day') {
			return d.toISOString().slice(0, 10)
		}
		if (groupBy === 'month') {
			const y = d.getUTCFullYear()
			const m = String(d.getUTCMonth() + 1).padStart(2, '0')
			return `${y}-${m}`
		}
		// ISO week number
		const weekInfo = this.getISOWeek(d)
		return `${weekInfo.year}-W${String(weekInfo.week).padStart(2, '0')}`
	}

	private getISOWeek(date: Date): { year: number; week: number } {
		const d = new Date(
			Date.UTC(
				date.getUTCFullYear(),
				date.getUTCMonth(),
				date.getUTCDate()
			)
		)
		// Thursday in current week decides the year.
		d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
		const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
		const weekNo = Math.ceil(
			((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
		)
		return { year: d.getUTCFullYear(), week: weekNo }
	}
}
