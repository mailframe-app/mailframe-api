import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'

import { PrismaService } from '@/core/prisma/prisma.service'

/**
 * Утилитарный класс для проверки доступа к ресурсам кампаний
 */
@Injectable()
export class CampaignValidator {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Проверяет существование кампании и права доступа пользователя к ней
	 * @param id ID кампании
	 * @param userId ID пользователя
	 * @param allowedStatuses Массив разрешенных статусов (опционально)
	 * @returns Объект кампании, если проверка пройдена
	 * @throws NotFoundException если кампания не найдена
	 * @throws ForbiddenException если нет доступа
	 * @throws ConflictException если недопустимый статус
	 */
	async validateCampaignAccess<
		T extends { id: string; userId: string | null; status: string }
	>(id: string, userId: string, allowedStatuses?: string[]): Promise<T> {
		const campaign = await this.prisma.campaign.findUnique({
			where: { id }
		})
		if (!campaign) {
			throw new NotFoundException('Кампания не найдена')
		}

		if (campaign.userId !== userId) {
			throw new ForbiddenException('Нет доступа к кампании')
		}

		if (allowedStatuses && !allowedStatuses.includes(campaign.status)) {
			throw new ConflictException(
				`Операция недоступна для кампании в статусе ${campaign.status}. Допустимые статусы: ${allowedStatuses.join(', ')}`
			)
		}

		return campaign as unknown as T
	}

	/**
	 * Проверяет существование и доступ к SMTP настройкам
	 * @param id ID настроек SMTP
	 * @param userId ID пользователя
	 * @returns Объект настроек SMTP, если проверка пройдена
	 * @throws NotFoundException если настройки не найдены
	 * @throws ForbiddenException если нет доступа
	 */
	async validateSmtpSettingsAccess<
		T extends { id: string; userId: string | null }
	>(id: string, userId: string): Promise<T> {
		const settings = await this.prisma.smtpSettings.findFirst({
			where: { id }
		})
		if (!settings) {
			throw new NotFoundException('SMTP настройки не найдены')
		}

		if (settings.userId !== userId) {
			throw new ForbiddenException(
				'Нет доступа к указанным SMTP настройкам'
			)
		}

		return settings as unknown as T
	}

	/**
	 * Проверяет существование и доступ к группе контактов
	 * @param id ID группы контактов
	 * @param userId ID пользователя
	 * @returns Объект группы контактов, если проверка пройдена
	 * @throws NotFoundException если группа не найдена
	 * @throws ForbiddenException если нет доступа
	 */
	async validateContactGroupAccess<
		T extends { id: string; userId: string | null }
	>(id: string, userId: string): Promise<T> {
		const group = await this.prisma.contactGroup.findFirst({
			where: { id }
		})
		if (!group) {
			throw new NotFoundException('Группа контактов не найдена')
		}

		if (group.userId !== userId) {
			throw new ForbiddenException(
				'Нет доступа к указанной группе контактов'
			)
		}

		return group as unknown as T
	}

	/**
	 * Проверяет существование и доступ к шаблону
	 * @param id ID шаблона
	 * @param userId ID пользователя
	 * @returns Объект шаблона, если проверка пройдена
	 * @throws NotFoundException если шаблон не найден
	 * @throws ForbiddenException если нет доступа
	 */
	async validateTemplateAccess<
		T extends { id: string; userId: string | null }
	>(id: string, userId: string): Promise<T> {
		const template = await this.prisma.emailTemplate.findFirst({
			where: { id }
		})
		if (!template) {
			throw new NotFoundException('Шаблон не найден')
		}

		if (template.userId !== userId) {
			throw new ForbiddenException('Нет доступа к указанному шаблону')
		}

		return template as unknown as T
	}

	/**
	 * Выбрасывает исключение "Кампания не найдена"
	 * @throws NotFoundException
	 */
	campaignNotFound(): never {
		throw new NotFoundException('Кампания не найдена')
	}

	/**
	 * Выбрасывает исключение "Нет доступа к кампании"
	 * @throws ForbiddenException
	 */
	campaignAccessDenied(): never {
		throw new ForbiddenException('Нет доступа к кампании')
	}
}
