import { BadRequestException, Injectable } from '@nestjs/common'

import { DateRange } from '../types/analytics.types'

/**
 * Утилитный класс для работы с диапазонами дат в аналитике
 */
@Injectable()
export class DateRangeUtil {
	/**
	 * Максимальный разрешенный диапазон дат в днях
	 */
	private readonly MAX_RANGE_DAYS = 180

	/**
	 * Преобразует строковые параметры from/to в объект DateRange с валидацией
	 * @param from - начало периода (ISO-8601, UTC)
	 * @param to - конец периода (ISO-8601, UTC)
	 * @returns объект DateRange с датами
	 * @throws BadRequestException если даты невалидны или диапазон слишком большой
	 */
	public parseDateRange(from?: string, to?: string): DateRange {
		const now = new Date()
		let toDate = to ? new Date(to) : now

		if (Number.isNaN(toDate.getTime())) {
			throw new BadRequestException('Invalid "to" date')
		}

		let fromDate: Date
		if (from) {
			fromDate = new Date(from)
			if (Number.isNaN(fromDate.getTime())) {
				throw new BadRequestException('Invalid "from" date')
			}
		} else {
			// По умолчанию 30 дней назад
			fromDate = new Date(toDate)
			fromDate.setUTCDate(fromDate.getUTCDate() - 30)
		}

		// Валидация диапазона
		if (fromDate > toDate) {
			throw new BadRequestException('"from" must be <= "to"')
		}

		// Проверка максимального диапазона
		const maxRangeMs = this.MAX_RANGE_DAYS * 24 * 60 * 60 * 1000
		if (toDate.getTime() - fromDate.getTime() > maxRangeMs) {
			throw new BadRequestException(
				`Range too large (max ${this.MAX_RANGE_DAYS} days)`
			)
		}

		return { from: fromDate, to: toDate }
	}

	/**
	 * Возвращает строковое представление диапазона дат
	 * @param range - объект DateRange
	 * @returns объект с строковыми представлениями дат
	 */
	public formatDateRange(range: DateRange): { from: string; to: string } {
		return {
			from: range.from.toISOString(),
			to: range.to.toISOString()
		}
	}

	/**
	 * Проверяет, находится ли дата в указанном диапазоне (включительно)
	 * @param date - проверяемая дата
	 * @param range - диапазон дат
	 * @returns true если дата в диапазоне, иначе false
	 */
	public isDateInRange(date: Date, range: DateRange): boolean {
		return date >= range.from && date <= range.to
	}
}
