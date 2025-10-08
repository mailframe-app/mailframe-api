import { Injectable } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class TagsCleanupService {
	constructor(
		private readonly logger: PinoLogger,
		private readonly prisma: PrismaService
	) {
		this.logger.setContext(TagsCleanupService.name)
	}

	@Cron(CronExpression.EVERY_DAY_AT_2PM)
	async cleanupOrphanedTags() {
		this.logger.info('Starting orphan tags cleanup...')
		try {
			const orphanTags = await this.prisma.templateTag.findMany({
				where: {
					reusableBlocks: { none: {} },
					templates: { none: {} }
				},
				select: { id: true }
			})

			if (orphanTags.length === 0) {
				this.logger.info('No orphan tags found. Cleanup complete.')
				return
			}

			const orphanTagIds = orphanTags.map(tag => tag.id)

			this.logger.warn(
				{ count: orphanTagIds.length },
				`Found ${orphanTagIds.length} orphan tags to delete.`
			)

			const { count } = await this.prisma.templateTag.deleteMany({
				where: {
					id: {
						in: orphanTagIds
					}
				}
			})

			this.logger.info(
				`Successfully deleted ${count} orphan tags. Cleanup finished.`
			)
		} catch (e) {
			const error = e instanceof Error ? e : new Error(String(e))
			this.logger.error(
				{ err: error },
				'An error occurred during orphan tags cleanup.'
			)
		}
	}
}
