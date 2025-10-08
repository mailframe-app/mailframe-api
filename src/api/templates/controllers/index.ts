import { CreateTemplateController } from './CreateTemplate.controller'
import { DeleteTemplateController } from './DeleteTemplate.controller'
import { DuplicateTemplateController } from './DuplicateTemplate.controller'
import { GetPreviewController } from './GetPreview.controller'
import { GetTemplateController } from './GetTemplate.controller'
import { GetTemplatesController } from './GetTemplates.controller'
import { SendTestEmailController } from './SendTestEmail.controller'
import { ToggleFavoriteController } from './ToggleFavorite.controller'
import { UpdateTemplateController } from './UpdateTemplate.controller'

export const TEMPLATES_CONTROLLERS = [
	CreateTemplateController,
	GetTemplatesController,
	GetTemplateController,
	UpdateTemplateController,
	DeleteTemplateController,
	DuplicateTemplateController,
	ToggleFavoriteController,
	GetPreviewController,
	SendTestEmailController
]
