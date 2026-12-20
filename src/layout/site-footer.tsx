'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronUp, RefreshCw, KeyRound } from 'lucide-react'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import { getSiteYear } from '@/lib/site-time'

/** 本地一言池：古典文论 + 技术格言，不依赖外部 API */
const QUOTES: { text: string; from: string }[] = [
	{ text: '操千曲而后晓声，观千剑而后识器。', from: '文心雕龙 · 知音' },
	{ text: '登山则情满于山，观海则意溢于海。', from: '文心雕龙 · 神思' },
	{ text: '寂然凝虑，思接千载；悄焉动容，视通万里。', from: '文心雕龙 · 神思' },
	{ text: '夫缀文者情动而辞发，观文者披文以入情。', from: '文心雕龙 · 知音' },
	{ text: '文变染乎世情，兴废系乎时序。', from: '文心雕龙 · 时序' },
	{ text: '积学以储宝，酌理以富才。', from: '文心雕龙 · 神思' },
	{ text: '简言以达旨，博文以该情。', from: '文心雕龙 · 征圣' },
	{ text: '任何足够先进的技术都与魔法无异。', from: 'Arthur C. Clarke' },
	{ text: '简单是可靠的前提。', from: 'Edsger W. Dijkstra' },
	{ text: '过早的优化是万恶之源。', from: 'Donald Knuth' },
	{ text: '程序是写给人读的，只是顺带能在机器上跑。', from: 'Harold Abelson' },
	{ text: '我们塑造工具，然后工具塑造我们。', from: 'Marshall McLuhan' }
]

const NAV_LINKS = [
	{ href: '/', label: '首页' },
	{ href: '/blog', label: '博客' },
	{ href: '/projects', label: '项目' },
	{ href: '/share', label: '友链' },
	{ href: '/guestbook', label: '留言板' },
	{ href: '/pictures', label: '图集' },
	{ href: '/about', label: '关于' }
]

const TECH = ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Vercel', 'Cloudflare']

export default function SiteFooter() {
	const pathname = usePathname()
	const { siteContent } = useConfigStore()
	const [qi, setQi] = useState(0)
	const [mounted, setMounted] = useState(false)
	const [open, setOpen] = useState(false)

	useEffect(() => {
		setQi(Math.floor(Math.random() * QUOTES.length))
		setMounted(true)
	}, [])

	// 首页是拖拽卡片画布，不放页脚
	if (pathname === '/') return null

	const name = siteContent?.meta?.username || 'InkStain'
	const description = siteContent?.meta?.description || ''
	const socials = (siteContent?.socialButtons ?? []) as Array<{ id: string; type: string; value: string; label: string }>
	const beian = siteContent?.beian as { text?: string; link?: string } | undefined
	const quote = QUOTES[qi % QUOTES.length]
	const year = mounted ? getSiteYear() : null

	return (
		<footer className='x-footer ink-fade-up relative z-10 mx-auto mt-16 w-full max-w-[1140px] px-6 pb-10 max-sm:px-4'>
			<div className='relative'>
				{/* ---------------- 展开态 ---------------- */}
				<div id='site-footer-panel' hidden={!open} className='x-footer__panel ink-card ink-card--dark ink-fade-up relative mb-3 overflow-hidden'>
					<div className='x-footer__rule' />

					<div className='grid gap-10 p-8 max-sm:p-6 sm:grid-cols-2 lg:grid-cols-4'>
						{/* 品牌区 */}
						<div className='lg:col-span-2'>
							<div className='flex items-center gap-3'>
								<Image src='/images/avatar.png' alt={name} width={48} height={48} className='x-footer__avatar h-12 w-12 rounded-full object-cover' />
								<div>
									<div className='x-footer__name'>{name}</div>
									<div className='x-footer__sub'>技术杂谈 · AGI / ACG / 文学文艺</div>
								</div>
							</div>
							<p className='x-footer__desc mt-4 max-w-md text-sm leading-relaxed'>{description}</p>

							{/* 一言 */}
							<button
								type='button'
								onClick={() => setQi(i => (i + 1) % QUOTES.length)}
								title='换一句'
								className='x-footer__quote group mt-5 w-full max-w-md rounded-2xl p-4 text-left'>
								<div className='text-sm leading-relaxed'>
									<span className='x-footer__quote-mark mr-1'>「</span>
									{mounted ? quote.text : QUOTES[0].text}
									<span className='x-footer__quote-mark ml-1'>」</span>
								</div>
								<div className='x-footer__sub mt-2 flex items-center justify-between text-[11px]'>
									<span>— {mounted ? quote.from : QUOTES[0].from}</span>
									<span className='flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100'>
										<RefreshCw className='h-3 w-3' />
										换一句
									</span>
								</div>
							</button>
						</div>

						{/* 导航 */}
						<div>
							<div className='x-footer__heading mb-4'>导航</div>
							<ul className='space-y-2.5'>
								{NAV_LINKS.map(l => (
									<li key={l.href}>
										<Link href={l.href} className='x-footer__link text-sm'>
											{l.label}
										</Link>
									</li>
								))}
							</ul>
						</div>

						{/* 连接 */}
						<div>
							<div className='x-footer__heading mb-4'>连接</div>
							<ul className='space-y-2.5'>
								{socials.map(s => (
									<li key={s.id}>
										<a
											href={s.type === 'email' ? `mailto:${s.value}` : s.value}
											target={s.type === 'email' ? undefined : '_blank'}
											rel='noreferrer'
											className='x-footer__link text-sm'>
											{s.label || (s.type === 'email' ? '邮箱' : s.type)}
										</a>
									</li>
								))}
								<li>
									<a href='/rss.xml' className='x-footer__link text-sm'>
										RSS 订阅
									</a>
								</li>
							</ul>
						</div>
					</div>

					{/* 技术栈 */}
					<div className='x-footer__tech flex flex-wrap gap-2 px-8 pb-6 max-sm:px-6'>
						{TECH.map(t => (
							<span key={t} className='x-footer__tech-chip'>
								{t}
							</span>
						))}
					</div>

					{/* 版权栏 */}
					<div className='x-footer__legal px-8 py-5 max-sm:px-6'>
						<div className='x-footer__sub flex flex-col items-center justify-between gap-2 text-xs sm:flex-row'>
							<div>
								© {year ?? '—'} {name} · 保留所有权利
							</div>
							<div className='flex items-center gap-3'>
								<Link href='/guestbook/manage' className='x-footer__link flex items-center gap-1'>
									<KeyRound className='h-3 w-3' />
									留言审核
								</Link>
								<span className='opacity-40'>·</span>
								<span>Powered by Next.js</span>
								{beian?.text ? (
									beian.link ? (
										<a href={beian.link} target='_blank' rel='noreferrer' className='hover:text-brand-ink transition-colors'>
											{beian.text}
										</a>
									) : (
										<span>{beian.text}</span>
									)
								) : null}
							</div>
						</div>
					</div>

					{/* 收起 */}
					<div className='flex justify-center px-8 pb-6 max-sm:px-6'>
						<button
							type='button'
							onClick={() => setOpen(false)}
							aria-expanded={open}
							aria-controls='site-footer-panel'
							className='x-footer__close flex items-center gap-1 rounded-full px-4 py-1.5 text-[11.5px]'>
							收起
							<ChevronUp className='h-3.5 w-3.5 rotate-180' />
						</button>
					</div>
				</div>

				{/* ---------------- 收起态 ---------------- */}
				<div hidden={open} className='x-footer__bar ink-card ink-card--dark flex min-h-[58px] items-center justify-between px-5'>
					<div className='x-footer__bar-brand flex min-w-0 items-center gap-3'>
						<Image src='/images/avatar.png' alt={name} width={28} height={28} className='x-footer__avatar h-7 w-7 rounded-full object-cover' />
						<span className='x-footer__name text-[13px]'>{name}</span>
						<span className='x-footer__sub text-[11px] whitespace-nowrap'>© {year ?? '—'}</span>
					</div>

					<div className='x-footer__bar-actions flex min-w-0 items-center gap-2' aria-label='页脚快捷入口'>
						<Link href='/guestbook/manage' title='留言审核' className='x-footer__bar-link x-footer__link flex items-center gap-1 text-[11px]'>
							<KeyRound className='h-3.5 w-3.5' />
							审核
						</Link>
						<Link href='/blog' className='x-footer__bar-link x-footer__link text-[11px]'>
							博客
						</Link>
						<Link href='/guestbook' className='x-footer__bar-link x-footer__link text-[11px]'>
							留言板
						</Link>
						<button
							type='button'
							onClick={() => setOpen(true)}
							aria-expanded={open}
							aria-controls='site-footer-panel'
							className='x-footer__expand flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px]'>
							展开页脚
							<ChevronUp className='h-3.5 w-3.5' />
						</button>
					</div>
				</div>
			</div>
		</footer>
	)
}
