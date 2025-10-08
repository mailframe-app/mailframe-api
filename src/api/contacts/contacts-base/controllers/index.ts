import { CreateContactController } from './create-contact.controller'
import { DeleteContactController } from './delete-contact.controller'
import { GetContactByIdController } from './get-contact-by-id.controller'
import { GetContactsController } from './get-contacts.controller'
import { GetTrashedContactsController } from './get-trashed-contacts.controller'
import { PermanentDeleteContactController } from './permanent-delete-contact.controller'
import { RestoreContactController } from './restore-contact.controller'
import { UpdateContactController } from './update-contact.controller'

export const CONTROLLERS = [
	CreateContactController,
	GetContactsController,
	GetTrashedContactsController,
	GetContactByIdController,
	UpdateContactController,
	DeleteContactController,
	RestoreContactController,
	PermanentDeleteContactController
]
