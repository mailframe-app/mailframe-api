/**
 * Общие типы для модуля аналитики
 */

/**
 * Представляет период времени для аналитических запросов
 */
export interface DateRange {
	/** Начало периода (ISO-8601, UTC) */
	from: Date
	/** Конец периода (ISO-8601, UTC) */
	to: Date
}

/**
 * Базовые параметры для всех аналитических запросов
 */
export interface AnalyticsBaseParams {
	/** ID пользователя */
	userId: string
	/** Часовой пояс для фронтенда (не влияет на расчеты) */
	tz?: string
}

/**
 * Параметры запроса с периодом времени
 */
export interface DateRangeParams extends AnalyticsBaseParams {
	/** Начало периода (ISO-8601, UTC) */
	from?: string
	/** Конец периода (ISO-8601, UTC) */
	to?: string
}

/**
 * Результат SQL-запроса для агрегации аналитики кампаний
 */
export interface CampaignAnalyticsAggregation {
	campaigns: bigint | null
	recipients: bigint | null
	sent: bigint | null
	failed: bigint | null
	opens: bigint | null
	clicks: bigint | null
	unsubs: bigint | null
}

/**
 * Результат SQL-запроса для агрегации воронки
 */
export interface FunnelAggregation {
	recipients: bigint | null
	sent: bigint | null
	failed: bigint | null
	opens: bigint | null
	clicks: bigint | null
	unsubs: bigint | null
}

/**
 * Типизированная структура для условий WHERE в Prisma запросах для EmailLog
 */
export interface EmailLogWhereClause {
	campaign: {
		userId: string
	}
	campaignId?: string
	sentAt?: DateCondition
	openedAt?: DateCondition
	clickedAt?: DateCondition
	status?: string
	errorMessage?: { not: null } | null
}

/**
 * Условие для фильтрации по дате
 */
export interface DateCondition {
	gte?: Date
	lte?: Date
	equals?: Date
}

/**
 * Информация о распределении вовлеченности
 */
export interface EngagementDistribution {
	/** Минимальное значение score */
	min: number
	/** Максимальное значение score */
	max: number
	/** Бины гистограммы */
	bins: EngagementBin[]
}

/**
 * Бин гистограммы вовлеченности
 */
export interface EngagementBin {
	/** Диапазон значений [min, max] */
	range: [number, number]
	/** Количество контактов в диапазоне */
	count: number
}

/**
 * Элемент топа ошибок
 */
export interface ErrorTopItem {
	/** Текст ошибки */
	message: string
	/** Количество */
	count: number
	/** Доля от всех FAILED (0..1) */
	share: number
	/** Время последнего появления */
	lastAt?: Date | null
}

/**
 * Точка временного ряда для производительности отправки
 */
export interface SendingPerformancePoint {
	/** Метка времени (ISO-8601, UTC) */
	t: string
	/** Количество отправленных в бакете */
	sent: number
}

/**
 * Точка временного ряда для метрик
 */
export interface TimeseriesPoint {
	/** Метка времени (ISO-8601, UTC) */
	t: string
	/** Значение метрики в бакете */
	value: number
}

/**
 * Сводные тоталы по метрикам
 */
export interface SummaryTotals {
	recipients: number
	sent: number
	failed: number
	opens: number
	clicks: number
	unsubs: number
	campaigns: number
	contactsTotal: number
	campaignsTotal: number
}

/**
 * Производные метрики
 */
export interface SummaryRates {
	deliveryRate: number
	openRate: number
	ctr: number
	clickToOpen: number
	unsubRate: number
	failRate: number
}
