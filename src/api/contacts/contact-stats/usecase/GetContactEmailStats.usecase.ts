import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class GetContactEmailStatsUseCase {
	constructor(private readonly prisma: PrismaService) {}

	public async execute(contactId: string, userId: string) {
		const contact = await this.prisma.contact.findUnique({
			where: { id: contactId },
			select: { id: true, userId: true }
		})
		if (!contact) throw new NotFoundException('Контакт не найден')
		if (contact.userId !== userId)
			throw new ForbiddenException('Нет доступа к контакту')

		const [
			sent,
			failed,
			opened,
			clicked,
			unsubscribed,
			firstSent,
			lastSent,
			lastOpened,
			lastClicked,
			campaigns
		] = await Promise.all([
			this.prisma.emailLog.count({
				where: { contactId, status: 'SENT' }
			}),
			this.prisma.emailLog.count({
				where: { contactId, status: 'FAILED' }
			}),
			this.prisma.emailLog.count({
				where: { contactId, openedAt: { not: null } }
			}),
			this.prisma.emailLog.count({
				where: { contactId, clickedAt: { not: null } }
			}),
			this.prisma.emailLog.count({
				where: { contactId, contact: { status: 'UNSUBSCRIBED' } }
			}),
			this.prisma.emailLog.findFirst({
				where: { contactId, sentAt: { not: null } },
				orderBy: { sentAt: 'asc' },
				select: { sentAt: true }
			}),
			this.prisma.emailLog.findFirst({
				where: { contactId, sentAt: { not: null } },
				orderBy: { sentAt: 'desc' },
				select: { sentAt: true }
			}),
			this.prisma.emailLog.findFirst({
				where: { contactId, openedAt: { not: null } },
				orderBy: { openedAt: 'desc' },
				select: { openedAt: true }
			}),
			this.prisma.emailLog.findFirst({
				where: { contactId, clickedAt: { not: null } },
				orderBy: { clickedAt: 'desc' },
				select: { clickedAt: true }
			}),
			this.prisma.emailLog.groupBy({
				by: ['campaignId'],
				where: { contactId },
				_count: { _all: true }
			})
		])

		return {
			contactId,
			sentCount: sent,
			failedCount: failed,
			openedCount: opened,
			clickedCount: clicked,
			unsubscribed: unsubscribed > 0,
			firstSentAt: firstSent?.sentAt ?? null,
			lastSentAt: lastSent?.sentAt ?? null,
			lastOpenedAt: lastOpened?.openedAt ?? null,
			lastClickedAt: lastClicked?.clickedAt ?? null,
			campaignsCount: campaigns.length
		}
	}
}
