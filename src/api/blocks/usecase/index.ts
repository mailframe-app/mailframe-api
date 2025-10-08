import { CreateBlockUseCase } from './CreateBlock.usecase'
import { DeleteBlockUseCase } from './DeleteBlock.usecase'
import { GetBlockContentUseCase } from './GetBlockContent/GetBlockContent.usecase'
import { GetBlocksUseCase } from './GetBlocks.usecase'
import { ToggleFavoriteUseCase } from './ToggleFavorite.usecase'
import { UpdateBlockUseCase } from './UpdateBlock.usecase'

export const BLOCKS_USECASES = [
	CreateBlockUseCase,
	UpdateBlockUseCase,
	GetBlocksUseCase,
	GetBlockContentUseCase,
	DeleteBlockUseCase,
	ToggleFavoriteUseCase
]
