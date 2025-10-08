import { AddMembersUsecase } from './AddMembers.usecase'
import { BulkDeleteGroupsUsecase } from './BulkDeleteGroups.usecase'
import { CloneGroupUsecase } from './CloneGroup.usecase'
import { CreateGroupUsecase } from './CreateGroup.usecase'
import { DeleteGroupUsecase } from './DeleteGroup.usecase'
import { GetGroupsUsecase } from './GetGroups.usecase'
import { MergeGroupsUsecase } from './MergeGroups.usecase'
import { RemoveMembersUsecase } from './RemoveMembers.usecase'
import { UpdateGroupUsecase } from './UpdateGroup.usecase'

export const GROUPS_USECASES = [
	CreateGroupUsecase,
	GetGroupsUsecase,
	UpdateGroupUsecase,
	DeleteGroupUsecase,
	AddMembersUsecase,
	RemoveMembersUsecase,
	CloneGroupUsecase,
	BulkDeleteGroupsUsecase,
	MergeGroupsUsecase
]
