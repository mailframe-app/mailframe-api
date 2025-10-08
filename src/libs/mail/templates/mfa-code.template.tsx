import {
	Body,
	Container,
	Font,
	Head,
	Heading,
	Hr,
	Html,
	Img,
	Preview,
	Section,
	Tailwind,
	Text
} from '@react-email/components'

interface MfaCodeTemplateProps {
    code: string;
}

const baseUrl = process.env.WEB_APPLICATION_URL

export function MfaCodeTemplate ({ code }: MfaCodeTemplateProps) {
	const logo = `${baseUrl}/Logo.png`

    return (
    <Html>
        <Head>
				<Font
					fontFamily='Geist'
					fallbackFontFamily='Arial'
					webFont={{
						url: 'https://fonts.googleapis.com/css2?family=Geist:wght@300;500;700&display=swap',
						format: 'woff2'
					}}
				/>
			</Head>
        <Tailwind>
            <Body className="bg-white my-auto mx-auto font-sans">
			<Preview>Ваш код двухфакторной аутентификации</Preview>
                <Container className="border border-solid border-[#eaeaea] rounded my-[40px] mx-auto p-[20px] w-[465px]">
                    <Section className="mt-[32px] text-center">
								<Img
									src={logo}
									width="237"
									height="100"
									alt="MailFrame"
									className="my-0 mx-auto"
								/>
                        <Heading className="text-black text-[24px] font-normal text-center p-0 my-[30px] mx-0">
                            Код подтверждения для MailFrame
                        </Heading>
                    </Section>
                    <Text className="text-black text-[14px] leading-[24px]">
                        Здравствуйте,
                    </Text>
                    <Text className="text-black text-[14px] leading-[24px]">
                        Для завершения входа в ваш аккаунт, пожалуйста, используйте следующий код подтверждения:
                    </Text>
                    <Section className="text-center mt-[32px] mb-[32px]">
                        <Text className="text-black text-[28px] font-bold tracking-wider">
                            {code}
                        </Text>
                    </Section>
                    <Text className="text-black text-[14px] leading-[24px]">
                        Этот код действителен в течение 5 минут. Если вы не запрашивали этот код, пожалуйста, проигнорируйте это письмо или свяжитесь с нашей службой поддержки.
                    </Text>
                    <Hr className="border border-solid border-[#eaeaea] my-[26px] mx-0 w-full" />
                    <Text className='mt-6 text-sm text-gray-400' style={{ fontFamily: 'Geist, Arial' }}>
								© {new Date().getFullYear()} MailFrame. Все права защищены.
							</Text>
                </Container>
            </Body>
			</Tailwind>
		</Html>
	)
}
