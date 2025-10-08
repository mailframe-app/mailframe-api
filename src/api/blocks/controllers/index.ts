import { CreateBlockController } from './create-block.controller'
import { DeleteBlockController } from './delete-block.controller'
import { GetBlockContentController } from './get-block-content.controller'
import { GetBlocksController } from './get-blocks.controller'
import { ToggleFavoriteController } from './toggle-favorite.controller'
import { UpdateBlockController } from './update-block.controller'

export const BLOCKS_CONTROLLERS = [
	CreateBlockController,
	GetBlocksController,
	GetBlockContentController,
	UpdateBlockController,
	DeleteBlockController,
	ToggleFavoriteController
]
