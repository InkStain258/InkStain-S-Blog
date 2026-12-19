'use client'
import { PropsWithChildren } from 'react'
import { useCenterInit } from '@/hooks/use-center'
import NavCard from '@/components/nav-card'
import { Toaster } from 'sonner'
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react'
import { useSize, useSizeInit } from '@/hooks/use-size'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import BackToTop from '@/components/back-to-top'
import ProseImageEnhancer from '@/components/prose-image-enhancer'
import TaskListLabels from '@/components/task-list-labels'
import CodeBlockEnhancer from '@/components/code-block-enhancer'
import RandomRoam from '@/components/random-roam'
import MusicCard from '@/components/music-card'
import SplashScreen from '@/components/splash-screen'
import PageTransition from '@/components/page-transition'
import WeatherWidget from '@/components/weather-widget'
import ReadingProgress from '@/components/reading-progress'
import ImageLightbox from '@/components/image-lightbox'
import SiteFooter from './site-footer'
import MobileTabbar from '@/components/mobile-tabbar'
import SearchDialog from '@/components/search-dialog'
import ReadingPrefs from '@/components/reading-prefs'
import { useTheme } from '@/hooks/use-theme'
import { usePathname } from 'next/navigation'
import AmbientStage from '@/components/ambient-stage'
import SiteDock from '@/components/site-dock'
import SoundRuntime from '@/components/sound-runtime'

export default function Layout({ children }: PropsWithChildren) {
	useCenterInit()
	useSizeInit()
	const { cardStyles, siteContent } = useConfigStore()
	// 装饰层开关（站点设置 → 首页外观），缺省按旧的「全开」逻辑之外保守取值
	const deco = (siteContent as any).decorations ?? {}
	const wantGlow = deco.glow ?? true
	const wantClick = deco.click ?? true
	const { maxSM } = useSize()
	const { theme } = useTheme()
	const pathname = usePathname()
	const isHome = pathname === '/'

	const backgroundImages = (siteContent.backgroundImages ?? []) as Array<{ id: string; url: string }>
	const currentBackgroundImageId = siteContent.currentBackgroundImageId
	const currentBackgroundImage =
		currentBackgroundImageId && currentBackgroundImageId.trim() ? backgroundImages.find(item => item.id === currentBackgroundImageId) : null

	return (
		<>
			{/* 键盘用户第一个 Tab 就能跳过导航与装饰层 */}
			<a
				href='#main-content'
				className='sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100000] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-black focus:shadow-lg'>
				跳到正文
			</a>
			<SoundRuntime />
			<SplashScreen />
			<SiteDock />
			{/* 文章页有目录进度条，全站顶部条只在列表/首页出现，避免两条进度打架 */}
			{!/^\/blog\/[^/]+$/.test(pathname || '') && <ReadingProgress />}
			<ImageLightbox />

			<Toaster
				position='bottom-right'
				richColors
				icons={{
					success: <CircleCheckIcon className='size-4' />,
					info: <InfoIcon className='size-4' />,
					warning: <TriangleAlertIcon className='size-4' />,
					error: <OctagonXIcon className='size-4' />,
					loading: <Loader2Icon className='size-4 animate-spin' />
				}}
				style={{ '--border-radius': '12px' } as React.CSSProperties}
			/>
			<AmbientStage theme={theme} interactive={wantGlow} pulses={wantClick} className={currentBackgroundImage ? 'opacity-45' : undefined} />
			{currentBackgroundImage && (
				<div
					className='fixed inset-0 z-[1] overflow-hidden'
					style={{
						backgroundImage: `url(${currentBackgroundImage.url})`,
						backgroundSize: 'cover',
						backgroundPosition: 'center',
						backgroundRepeat: 'no-repeat'
					}}
				/>
			)}

			{/* min-h-full 而不是 h-full：内容比视口高时，main 要能被撑开，
			    否则页面高度锁在 100vh，滚动落到 body 上，window.scrollY 永远是 0
			    —— 阅读进度条、回到顶部、滚动联动全部失效（手机上尤其明显）。 */}
			<main id='main-content' className='relative z-10 min-h-full pb-20 sm:pb-0'>
				<ProseImageEnhancer />
				<TaskListLabels />
				<CodeBlockEnhancer />
				<NavCard />
				<RandomRoam />
				<PageTransition>{children}</PageTransition>
				<SiteFooter />
				{!maxSM && (siteContent as any).homeLayout !== 'magazine' && cardStyles.musicCard?.enabled !== false && <MusicCard />}
				{!maxSM && isHome && (
					<div className='fixed bottom-6 left-6 z-40 w-36'>
						<WeatherWidget />
					</div>
				)}
			</main>

			<MobileTabbar />
			<SearchDialog />
			<ReadingPrefs />
			<BackToTop />
		</>
	)
}
