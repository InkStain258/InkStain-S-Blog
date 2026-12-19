'use client'

import Card from '@/components/card'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Home as HomeIcon, MessageSquareText } from 'lucide-react'
import { useCenterStore } from '@/hooks/use-center'
import { CARD_SPACING } from '@/consts'
import ScrollOutlineSVG from '@/svgs/scroll-outline.svg'
import ScrollFilledSVG from '@/svgs/scroll-filled.svg'
import ProjectsFilledSVG from '@/svgs/projects-filled.svg'
import ProjectsOutlineSVG from '@/svgs/projects-outline.svg'
import AboutFilledSVG from '@/svgs/about-filled.svg'
import AboutOutlineSVG from '@/svgs/about-outline.svg'
import ShareFilledSVG from '@/svgs/share-filled.svg'
import ShareOutlineSVG from '@/svgs/share-outline.svg'
import WebsiteFilledSVG from '@/svgs/website-filled.svg'
import WebsiteOutlineSVG from '@/svgs/website-outline.svg'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { useSize } from '@/hooks/use-size'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import { HomeDraggableLayer } from '@/app/(home)/home-draggable-layer'

const GuestbookOutline = ({ className }: { className?: string }) => <MessageSquareText className={className} strokeWidth={1.6} />
const GuestbookFilled = ({ className }: { className?: string }) => (
	<MessageSquareText className={className} strokeWidth={1.6} fill='currentColor' fillOpacity={0.16} />
)

const HomeOutline = ({ className }: { className?: string }) => <HomeIcon className={className} strokeWidth={1.6} />
const HomeFilled = ({ className }: { className?: string }) => <HomeIcon className={className} strokeWidth={1.6} fill='currentColor' fillOpacity={0.16} />

const list = [
	{ icon: HomeOutline, iconActive: HomeFilled, label: '首页', hint: '卷首', href: '/' },
	{ icon: ScrollOutlineSVG, iconActive: ScrollFilledSVG, label: '近期文章', hint: '手记', href: '/blog' },
	{ icon: ProjectsOutlineSVG, iconActive: ProjectsFilledSVG, label: '我的项目', hint: '造物', href: '/projects' },
	{ icon: AboutOutlineSVG, iconActive: AboutFilledSVG, label: '关于网站', hint: '自述', href: '/about' },
	{ icon: ShareOutlineSVG, iconActive: ShareFilledSVG, label: '友链', hint: '同游', href: '/share' },
	{ icon: WebsiteOutlineSVG, iconActive: WebsiteFilledSVG, label: '近期关注项目', hint: '观星', href: '/starred' },
	{ icon: GuestbookOutline, iconActive: GuestbookFilled, label: '留言板', hint: '题壁', href: '/guestbook' }
]

function NavItem({ item, active, compact = false }: { item: (typeof list)[number]; active: boolean; compact?: boolean }) {
	return (
		<Link
			aria-current={active ? 'page' : undefined}
			aria-label={item.label}
			href={item.href}
			className={clsx('x-nav-item', active && 'is-active', compact && 'x-nav-item--compact')}
			data-sfx='tap'>
			<span className='x-nav-item__icon'>{active ? <item.iconActive className='h-[18px] w-[18px]' /> : <item.icon className='h-[18px] w-[18px]' />}</span>
			{!compact && (
				<span className='x-nav-item__copy'>
					<span className='x-nav-item__label'>{item.label}</span>
					<span className='x-nav-item__hint'>{item.hint}</span>
				</span>
			)}
			<span aria-hidden className='x-nav-item__mark' />
		</Link>
	)
}

export default function NavCard() {
	const pathname = usePathname()
	const center = useCenterStore()
	const [show, setShow] = useState(false)
	const { maxSM, maxLG, width: viewportW } = useSize()
	const { siteContent, cardStyles } = useConfigStore()
	const styles = cardStyles.navCard
	const hiCardStyles = cardStyles.hiCard

	const activeIndex = useMemo(() => list.findIndex(item => item.href === pathname), [pathname])
	const magazine = pathname === '/' && siteContent.homeLayout === 'magazine'

	useEffect(() => {
		setShow(true)
	}, [])

	let form = useMemo(() => {
		if (pathname === '/') return 'full'
		if (pathname === '/write' || pathname.startsWith('/write/')) return 'mini'
		return 'icons'
	}, [pathname])
	if (maxSM) form = 'icons'
	if (magazine && maxLG) form = 'icons'

	let position = useMemo(() => {
		if (magazine) {
			const outer = Math.max(0, center.x * 2 - 1460) / 2
			return { x: Math.round(outer + 24 + (styles.offsetX ?? 0)), y: 16 }
		}
		if (form === 'full') {
			const x = styles.offsetX !== null ? center.x + styles.offsetX : center.x - hiCardStyles.width / 2 - styles.width - CARD_SPACING
			const y = styles.offsetY !== null ? center.y + styles.offsetY : center.y + hiCardStyles.height / 2 - styles.height
			return { x, y }
		}
		return { x: 24, y: 16 }
	}, [form, center, styles, hiCardStyles, magazine])

	const size = useMemo<{ width: number; height?: number }>(() => {
		if (form === 'mini') return { width: 64, height: 64 }
		if (form === 'icons') {
			if (maxSM) return { width: 62, height: 60 }
			const avail = viewportW ? Math.min(438, viewportW - 104) : 438
			return { width: Math.max(296, avail), height: 60 }
		}
		return { width: styles.width || 280 }
	}, [form, styles, viewportW, maxSM])

	if (maxSM) position = { x: 12, y: 10 }

	if (!show) return null

	if (magazine && !maxLG) {
		return (
			<aside className='x-nav-shell' aria-label='主导航'>
				<span aria-hidden className='x-nav-shell__halo' />
				<Link className='x-nav-brand' href='/' aria-label='回到首页' data-sfx='tap'>
					<span className='x-nav-brand__avatar'>
						<Image src='/images/avatar.png' alt='avatar' width={48} height={48} priority />
					</span>
					<span className='x-nav-brand__copy'>
						<span className='x-nav-brand__name'>InkStain</span>
						<span className='x-nav-brand__sub'>墨痕 · 手记</span>
					</span>
				</Link>

				<div className='x-nav-divider'>
					<span>卷目</span>
					<i aria-hidden />
				</div>

				<nav className='x-nav-list'>
					{list.map((item, index) => (
						<NavItem key={item.href} item={item} active={activeIndex === index || pathname === item.href} />
					))}
				</nav>

				<div className='x-nav-foot'>
					<span className='x-nav-seal'>观</span>
					<span className='x-nav-foot__copy'>
						<strong>静观万象</strong>
						<small>赋术予文 · 泼墨为痕</small>
					</span>
				</div>
			</aside>
		)
	}

	return (
		<HomeDraggableLayer cardKey='navCard' x={position.x} y={position.y} width={size.width} height={size.height}>
			<Card
				order={styles.order}
				width={size.width}
				height={size.height}
				x={position.x}
				y={position.y}
				className={clsx('x-nav-legacy', `x-nav-legacy--${form}`, 'z-[70]', form !== 'full' && 'overflow-hidden', form === 'mini' && 'p-3')}>
				<Link className='x-nav-legacy__brand' href='/' aria-label='回到首页' data-sfx='tap'>
					<span className='x-nav-brand__avatar x-nav-brand__avatar--small'>
						<Image src='/images/avatar.png' alt='avatar' width={form === 'icons' ? 34 : 40} height={form === 'icons' ? 34 : 40} priority />
					</span>
					{form === 'full' && (
						<span className='x-nav-brand__copy'>
							<span className='x-nav-brand__name'>InkStain's Blog</span>
							<span className='x-nav-brand__sub'>墨痕 · 手记</span>
						</span>
					)}
				</Link>

				{(form === 'full' || (form === 'icons' && !maxSM)) && (
					<>
						{form !== 'icons' && (
							<div className='x-nav-divider'>
								<span>卷目</span>
								<i aria-hidden />
							</div>
						)}
						<nav className={clsx('x-nav-legacy__list', form === 'icons' && 'x-nav-legacy__list--icons')}>
							{list.map((item, index) => (
								<NavItem key={item.href} item={item} active={activeIndex === index || pathname === item.href} compact={form === 'icons'} />
							))}
						</nav>
					</>
				)}
			</Card>
		</HomeDraggableLayer>
	)
}
