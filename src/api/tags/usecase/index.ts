import { CreateTagUseCase } from './CreateTag.usecase'
import { DeleteTagUseCase } from './DeleteTag.usecase'
import { GetTagsUseCase } from './GetTags.usecase'

export const TAGS_USECASES = [
	CreateTagUseCase,
	GetTagsUseCase,
	DeleteTagUseCase
]
