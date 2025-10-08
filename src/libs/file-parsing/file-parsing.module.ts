import { Module } from '@nestjs/common'

import { FileParsingService } from './file-parsing.service'

@Module({
	providers: [FileParsingService],
	exports: [FileParsingService]
})
export class FileParsingModule {}
