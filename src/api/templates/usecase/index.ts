import { CreateTemplateUseCase } from './CreateTemplate.usecase'
import { DeleteTemplateUseCase } from './DeleteTemplate.usecase'
import { DuplicateTemplateUseCase } from './DuplicateTemplate.usecase'
import { GetPreviewUseCase } from './GetPreview.usecase'
import { GetTemplateUseCase } from './GetTemplate.usecase'
import { GetTemplatesUseCase } from './GetTemplates.usecase'
import { SendTestEmailUseCase } from './SendTestEmail.usecase'
import { ToggleFavoriteUseCase } from './ToggleFavorite.usecase'
import { UpdateTemplateUseCase } from './UpdateTemplate.usecase'

export const TEMPLATES_USECASES = [
	CreateTemplateUseCase,
	GetTemplatesUseCase,
	GetTemplateUseCase,
	UpdateTemplateUseCase,
	DeleteTemplateUseCase,
	DuplicateTemplateUseCase,
	ToggleFavoriteUseCase,
	GetPreviewUseCase,
	SendTestEmailUseCase
]
