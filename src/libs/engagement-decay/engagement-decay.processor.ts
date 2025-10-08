import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Job } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

type DecayJobData = { dryRun?: boolean }

@Processor('engagement-decay')
@Injectable()
export class EngagementDecayProcessor extends WorkerHost {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: PinoLogger,
		private readonly config: ConfigService
	) {
		super()
	}

	public async process(job: Job<DecayJobData>) {
		const enabled =
			(
				this.config.get<string>('ENGAGEMENT_DECAY_ENABLED') || 'true'
			).toLowerCase() === 'true'
		if (!enabled) {
			this.logger.info('Engagement decay disabled')
			return
		}
		const dryRun = !!job.data?.dryRun
		const percent =
			Number(this.config.get<number>('ENGAGEMENT_DECAY_PERCENT')) || 5 // %
		const minScore =
			Number(this.config.get<number>('ENGAGEMENT_DECAY_MIN_SCORE')) || 0
		const maxDelta =
			Number(this.config.get<number>('ENGAGEMENT_DECAY_MAX_DELTA')) || 50
		const activeOnly =
			(
				this.config.get<string>('ENGAGEMENT_DECAY_ACTIVE_ONLY') ||
				'true'
			).toLowerCase() === 'true'
		const batchSize =
			Number(this.config.get<number>('ENGAGEMENT_DECAY_BATCH_SIZE')) ||
			5000

		// Уменьшаем |score| на процент (в абсолюте), ограничивая максимумом, и не опуская ниже minScore
		// SQL для Postgres: score = GREATEST(minScore, score - LEAST(maxDelta, CEIL(ABS(score) * percent/100)))
		const sql = `
			WITH cte AS (
				SELECT id
				FROM contacts
				WHERE is_deleted = false
				  AND engagement_score > $1
				  AND (NOT $2::boolean OR status = 'ACTIVE')
				ORDER BY id
				LIMIT $3
			)
			UPDATE contacts AS c
			SET engagement_score = GREATEST($4, engagement_score - LEAST($5, CEIL(ABS(engagement_score) * $6)))
			FROM cte
			WHERE c.id = cte.id
			RETURNING c.id
		`

		let total = 0
		while (true) {
			const updated = await this.prisma.$queryRaw<any[]>(
				sql as any,
				minScore,
				activeOnly,
				batchSize,
				minScore,
				maxDelta,
				percent / 100
			)
			if (!Array.isArray(updated) || updated.length === 0) break
			total += updated.length
			if (dryRun) break
		}
		this.logger.info({ total }, 'Engagement decay applied')
	}
}
