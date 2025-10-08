import { PrismaService } from '@/core/prisma/prisma.service'

const translitMap: Record<string, string> = {
	а: 'a',
	б: 'b',
	в: 'v',
	г: 'g',
	д: 'd',
	е: 'e',
	ё: 'e',
	ж: 'zh',
	з: 'z',
	и: 'i',
	й: 'y',
	к: 'k',
	л: 'l',
	м: 'm',
	н: 'n',
	о: 'o',
	п: 'p',
	р: 'r',
	с: 's',
	т: 't',
	у: 'u',
	ф: 'f',
	х: 'h',
	ц: 'ts',
	ч: 'ch',
	ш: 'sh',
	щ: 'sch',
	ъ: '',
	ы: 'y',
	ь: '',
	э: 'e',
	ю: 'yu',
	я: 'ya'
}

export function generateSlug(name: string): string {
	return name
		.toLowerCase()
		.replace(/[а-яё]/g, char => translitMap[char] || char)
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.substring(0, 50)
}

export async function generateUniqueSlug(
	prisma: PrismaService,
	name: string,
	userId: string
): Promise<string> {
	let slug = generateSlug(name)
	let counter = 1

	while (
		await prisma.templateTag.findFirst({
			where: { slug, userId }
		})
	) {
		slug = `${generateSlug(name)}-${counter}`
		counter++
	}

	return slug
}
