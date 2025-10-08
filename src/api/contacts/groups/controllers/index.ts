import { AddMembersController } from './add-members.controller'
import { BulkDeleteGroupsController } from './bulk-delete-groups.controller'
import { CloneGroupController } from './clone-group.controller'
import { CreateGroupController } from './create-group.controller'
import { DeleteGroupController } from './delete-group.controller'
import { GetGroupsController } from './get-groups.controller'
import { MergeGroupsController } from './merge-groups.controller'
import { RemoveMembersController } from './remove-members.controller'
import { UpdateGroupController } from './update-group.controller'

export const GROUPS_CONTROLLERS = [
	CreateGroupController,
	GetGroupsController,
	UpdateGroupController,
	DeleteGroupController,
	AddMembersController,
	RemoveMembersController,
	CloneGroupController,
	BulkDeleteGroupsController,
	MergeGroupsController
]
