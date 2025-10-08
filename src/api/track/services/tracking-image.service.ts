import { Injectable } from '@nestjs/common'

@Injectable()
export class TrackingImageService {
	private readonly oneByOneGif = Buffer.from(
		// Minimal 1x1 transparent GIF
		'R0lGODlhAQABAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
		'base64'
	)

	public getOneByOneGif(): Buffer {
		return this.oneByOneGif
	}
}
