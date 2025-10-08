import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsISO8601, IsOptional, IsString, IsUUID } from 'class-validator'

export class CreateCampaignDto {
	@ApiPropertyOptional({
		description: 'Название кампании (если не передано — сгенерируем)'
	})
	@IsOptional()
	@IsString()
	name?: string

	@ApiPropertyOptional({ description: 'ID настроек SMTP' })
	@IsOptional()
	@IsUUID()
	smtpSettingsId?: string

	@ApiPropertyOptional({ description: 'ID группы контактов' })
	@IsOptional()
	@IsUUID()
	contactGroupId?: string

	@ApiPropertyOptional({ description: 'ID шаблона письма' })
	@IsOptional()
	@IsUUID()
	templateId?: string

	@ApiPropertyOptional({ description: 'Тема письма' })
	@IsOptional()
	@IsString()
	subject?: string

	@ApiPropertyOptional({ description: 'Расписание запуска (ISO 8601)' })
	@IsOptional()
	@IsISO8601()
	scheduledAt?: string
}
