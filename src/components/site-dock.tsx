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
			className='site-dock-btn relative'>
			{enabled ? <Volume2 className='h-[17px] w-[17px]' /> : <VolumeX className='h-[17px] w-[17px] opacity-65' />}
			<span
				aria-hidden
				className={`absolute right-2 bottom-2 h-1.5 w-1.5 rounded-full transition-all duration-300 ${
					enabled ? 'bg-brand shadow-[0_0_8px_var(--color-brand)]' : 'bg-secondary/35'
				}`}
			/>
		</button>
	)
}

export default function SiteDock() {
	const openSearch = () => window.dispatchEvent(new CustomEvent('inkstain:open-search'))

	return (
		<div className='site-dock glass-2 fixed top-3 right-3 z-50 flex items-center gap-1 rounded-2xl p-1 sm:top-4 sm:right-4' role='group' aria-label='站点控制'>
			<button type='button' onClick={openSearch} aria-label='搜索' title='搜索（⌘/Ctrl + K）' data-sfx='none' className='site-dock-btn site-dock-search'>
				<Search className='h-[17px] w-[17px]' />
			</button>
			<SoundToggle />
			<ThemeToggle />
		</div>
	)
}
