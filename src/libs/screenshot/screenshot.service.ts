import { Injectable } from '@nestjs/common'
import * as fs from 'fs'
import { PinoLogger } from 'nestjs-pino'
import * as path from 'path'
import puppeteer, { Browser, Page } from 'puppeteer'

@Injectable()
export class ScreenshotService {
	constructor(private readonly logger: PinoLogger) {}

	async generateFromHtml(html: string): Promise<Buffer> {
		const fullHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        width: 600px;
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        background: #ffffff;
                        line-height: 1.4;
                        display: inline-block;
                    }
                </style>
            </head>
            <body>${html}</body>
            </html>
        `

		let browser: Browser | null = null
		let page: Page | null = null

		try {
			browser = await puppeteer.launch({
				headless: true,
				args: [
					'--no-sandbox',
					'--disable-setuid-sandbox',
					'--disable-dev-shm-usage',
					'--disable-accelerated-2d-canvas',
					'--no-first-run',
					'--no-zygote',
					'--disable-gpu',
					'--disable-extensions'
				],
				timeout: 30000,
				protocolTimeout: 30000
			})

			page = await browser.newPage()

			page.setDefaultTimeout(15000)
			page.setDefaultNavigationTimeout(30000)

			await page.setViewport({
				width: 794,
				height: 600,
				deviceScaleFactor: 1
			})

			await page.setContent(fullHtml, {
				waitUntil: 'networkidle2',
				timeout: 30000
			})

			// Проверяем статус загрузки изображений для диагностики
			const imageStatus = await page.evaluate(() => {
				const images = Array.from(document.images)
				return images.map(img => ({
					src: img.src,
					complete: img.complete,
					naturalWidth: img.naturalWidth,
					naturalHeight: img.naturalHeight
				}))
			})

			if (imageStatus.length > 0) {
				this.logger.info(`Найдено изображений: ${imageStatus.length}`)
				imageStatus.forEach((img, index) => {
					this.logger.info(
						`Изображение ${index + 1}: ${img.src} - загружено: ${img.complete} (${img.naturalWidth}x${img.naturalHeight})`
					)
				})
			}

			const bodyHandle = await page.$('body')
			if (!bodyHandle) {
				throw new Error('Не удалось найти <body> на странице.')
			}

			const imageBuffer = await bodyHandle.screenshot({
				type: 'png',
				encoding: 'binary'
			})

			await bodyHandle.dispose()

			return Buffer.from(imageBuffer)
		} catch (error: any) {
			this.logger.error(
				`Ошибка генерации скриншота: ${error.message}`,
				error.stack
			)
			throw new Error(`Ошибка генерации скриншота: ${error.message}`)
		} finally {
			if (page && !page.isClosed()) {
				await page
					.close()
					.catch(err =>
						this.logger.warn(
							`Ошибка закрытия страницы: ${err.message}`
						)
					)
			}
			if (browser && browser.connected) {
				await browser
					.close()
					.catch(err =>
						this.logger.warn(
							`Ошибка закрытия браузера: ${err.message}`
						)
					)
			}
		}
	}

	async generateEmptyPreview(): Promise<Buffer> {
		try {
			const emptyPreviewPath = path.join(
				process.cwd(),
				'src/libs/screenshot/assets',
				'empty-template-preview.png'
			)
			return fs.readFileSync(emptyPreviewPath)
		} catch (error: any) {
			this.logger.error(
				`Ошибка загрузки пустого превью: ${error.message}`,
				error.stack
			)
			throw new Error(`Ошибка загрузки пустого превью: ${error.message}`)
		}
	}
}
