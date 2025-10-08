import {
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

@Injectable()
export class GetContactEmailLogsUseCase {
	constructor(private readonly prisma: PrismaService) {}

	public async execute(
		contactId: string,
		userId: string,
		page = 1,
		limit = 25
	) {
		const contact = await this.prisma.contact.findUnique({
			where: { id: contactId },
			select: { id: true, userId: true }
		})
		if (!contact) throw new NotFoundException('Контакт не найден')
		if (contact.userId !== userId)
			throw new ForbiddenException('Нет доступа к контакту')

		const skip = (page - 1) * limit
		const [total, logs] = await Promise.all([
			this.prisma.emailLog.count({ where: { contactId } }),
			this.prisma.emailLog.findMany({
				where: { contactId },
				orderBy: { sentAt: 'desc' },
				skip,
				take: limit,
				select: {
					id: true,
					status: true,
					errorMessage: true,
					sentAt: true,
					openedAt: true,
					clickedAt: true,
					campaign: {
						select: { id: true, name: true, subject: true }
					}
				}
			})
		])

		return {
			page,
			limit,
			total,
			items: logs.map(l => ({
				id: l.id,
				status: l.status,
				errorMessage: l.errorMessage,
				sentAt: l.sentAt,
				openedAt: l.openedAt,
				clickedAt: l.clickedAt,
				campaign: l.campaign
			}))
		}
	}
}
