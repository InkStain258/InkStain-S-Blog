'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Home, Images, Search, UserRound } from 'lucide-react'
import clsx from 'clsx'

/**
 * 手机底部导航。
 *
 * 只在 <640px 出现（`sm:hidden`）。桌面端左侧有固定导航，这里不参与。
 * 五个入口取访问频率最高的路径，其余（项目 / 友链 / 留言板）留在页脚与「逛逛」里；
 * 搜索项直接唤起站内弹窗，不离开当前页面。
 *
 * 安全区：iPhone 有 home indicator，底部用 env(safe-area-inset-bottom) 兜住。
 */
const ITEMS = [
	{ href: '/', label: '首页', Icon: Home, match: (p: string) => p === '/' },
	{ href: '/blog', label: '文章', Icon: BookOpen, match: (p: string) => p.startsWith('/blog') },
	{ href: '/pictures', label: '相册', Icon: Images, match: (p: string) => p.startsWith('/pictures') },
	{ href: '/about', label: '关于', Icon: UserRound, match: (p: string) => p.startsWith('/about') }
]

export default function MobileTabbar() {
	const pathname = usePathname() || '/'

	const openSearch = () => {
		window.dispatchEvent(new CustomEvent('inkstain:open-search'))
	}

	return (
		<nav aria-label='主导航' className='x-tabbar fixed inset-x-0 bottom-0 z-40 sm:hidden' style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
			<div className='x-tabbar__track'>
				{ITEMS.map(({ href, label, Icon, match }) => {
					const active = match(pathname)
					return (
						<Link key={href} href={href} aria-current={active ? 'page' : undefined} className={clsx('x-tabbar__item', active && 'is-active')}>
							<span aria-hidden className='x-tabbar__spark' />
							<Icon className='h-[18px] w-[18px]' strokeWidth={active ? 2.2 : 1.8} />
							<span className='x-tabbar__label'>{label}</span>
						</Link>
					)
				})}
				<button type='button' onClick={openSearch} aria-label='搜索' data-sfx='none' className='x-tabbar__item x-tabbar__search'>
					<span aria-hidden className='x-tabbar__spark' />
					<Search className='h-[18px] w-[18px]' strokeWidth={1.8} />
					<span className='x-tabbar__label'>寻章</span>
				</button>
			</div>
		</nav>
	)
}
