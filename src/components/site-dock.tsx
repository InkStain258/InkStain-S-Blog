'use client'

import { Search, Volume2, VolumeX } from 'lucide-react'
import ThemeToggle from '@/components/theme-toggle'
import { playSound, useSoundStore } from '@/lib/sound-effects'

function SoundToggle() {
	const enabled = useSoundStore(state => state.enabled)
	const hydrated = useSoundStore(state => state.hydrated)
	const setEnabled = useSoundStore(state => state.setEnabled)

	const toggle = () => {
		const next = !enabled
		if (next) {
			setEnabled(true)
			playSound('toggle', { force: true })
		} else {
			playSound('toggle', { force: true })
			setEnabled(false)
		}
	}

	return (
		<button
			type='button'
			onClick={toggle}
			aria-label={enabled ? '关闭交互音效' : '开启交互音效'}
			aria-pressed={enabled}
			title={enabled ? '关闭交互音效' : '开启交互音效'}
			data-sfx='none'
			data-hydrated={hydrated ? 'true' : 'false'}
			className='x-dock__btn site-dock-btn relative'
			data-label={enabled ? '静音' : '启声'}>
			{enabled ? <Volume2 className='h-[17px] w-[17px]' /> : <VolumeX className='h-[17px] w-[17px] opacity-65' />}
			<span className='x-dock__char' aria-hidden>
				声
			</span>
			<span aria-hidden className={`x-dock__status ${enabled ? 'is-on' : ''}`} />
		</button>
	)
}

export default function SiteDock() {
	const openSearch = () => window.dispatchEvent(new CustomEvent('inkstain:open-search'))

	return (
		<div className='x-dock fixed top-3 right-3 z-50 flex items-center sm:top-4 sm:right-4' role='group' aria-label='站点控制'>
			<span aria-hidden className='x-dock__gem' />
			<button
				type='button'
				onClick={openSearch}
				aria-label='搜索'
				title='搜索（⌘/Ctrl + K）'
				data-sfx='none'
				className='x-dock__btn site-dock-btn x-dock__search'
				data-label='寻章'>
				<Search className='h-[17px] w-[17px]' />
				<span className='x-dock__char' aria-hidden>
					寻
				</span>
			</button>
			<SoundToggle />
			<ThemeToggle />
		</div>
	)
}
