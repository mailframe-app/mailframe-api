import { InjectQueue } from '@nestjs/bullmq'
import {
	ForbiddenException,
	Injectable,
	InternalServerErrorException,
	NotFoundException
} from '@nestjs/common'
import { Queue } from 'bullmq'
import { PinoLogger } from 'nestjs-pino'

import { PrismaService } from '@/core/prisma/prisma.service'

import { SendTestEmailDto, SendTestEmailResponseDto } from '../dtos'

@Injectable()
export class SendTestEmailUseCase {
	constructor(
		private readonly prisma: PrismaService,
		@InjectQueue('mail') private readonly mailQueue: Queue,
		private readonly logger: PinoLogger
	) {}

	async execute(
		templateId: string,
		dto: SendTestEmailDto,
		userId: string
	): Promise<SendTestEmailResponseDto> {
		// 1. Находим шаблон с необходимыми данными
		const template = await this.prisma.emailTemplate.findUnique({
			where: { id: templateId },
			select: {
				id: true,
				name: true,
				bodyHtml: true,
				variableMapping: true,
				isSystem: true,
				userId: true
			}
		})

		if (!template) {
			throw new NotFoundException('Шаблон не найден')
		}

		// 2. Проверяем права доступа (владелец или системный шаблон)
		if (!template.isSystem && template.userId !== userId) {
			throw new ForbiddenException('У вас нет доступа к этому шаблону')
		}

		// 3. Подготавливаем HTML контент
		let processedHtml = template.bodyHtml || '<p>Пустой шаблон</p>'

		// 4. Заменяем переменные из testVariables
		if (dto.testVariables) {
			Object.entries(dto.testVariables).forEach(([variable, value]) => {
				// Заменяем все вхождения переменной на значение
				processedHtml = processedHtml.replaceAll(variable, value)
			})
		}

		// 5. Заменяем оставшиеся переменные значениями по умолчанию из variableMapping
		const variableMapping = template.variableMapping as any
		if (variableMapping) {
			Object.entries(variableMapping).forEach(
				([variable, config]: [string, any]) => {
					if (processedHtml.includes(variable) && config?.default) {
						processedHtml = processedHtml.replaceAll(
							variable,
							config.default
						)
					}
				}
			)
		}

		// 6. Оборачиваем в базовую HTML структуру
		const finalHtml = `<!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        width: 600px;
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        background: #ffffff;
                        line-height: 1.4;
                        display: inline-block;
                    }
                </style>
            </head>
<body>
  ${processedHtml}
</body>
</html>`

		// 7. Подготавливаем тему письма
		const subject = dto.subject || `Тест шаблона: ${template.name}`

		// 8. Отправляем письмо через MailService
		try {
			this.logger.info(
				{
					templateId,
					userId,
					recipientEmail: dto.recipientEmail,
					subject
				},
				'Отправляем тестовое письмо'
			)

			await this.mailQueue.add(
				'send-email',
				{
					email: dto.recipientEmail,
					subject,
					html: finalHtml
				},
				{
					attempts: 5,
					backoff: {
						type: 'exponential',
						delay: 5000
					}
				}
			)

			const sentAt = new Date()

			this.logger.info(
				{
					templateId,
					userId,
					recipientEmail: dto.recipientEmail,
					sentAt
				},
				'Тестовое письмо успешно отправлено'
			)

			return {
				success: true,
				message: 'Тестовое письмо успешно отправлено',
				sentAt
			}
		} catch (error) {
			this.logger.error(
				{
					templateId,
					userId,
					recipientEmail: dto.recipientEmail,
					error:
						error instanceof Error ? error.message : String(error)
				},
				'Ошибка отправки тестового письма'
			)

			throw new InternalServerErrorException(
				'Не удалось отправить тестовое письмо. Попробуйте еще раз.'
			)
		}
	}
}
