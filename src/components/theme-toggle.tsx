'use client'
import { Sun, Moon, Coffee } from 'lucide-react'
import { useTheme } from '@/hooks/use-theme'

export default function ThemeToggle({ className }: { className?: string }) {
	const { theme, toggle } = useTheme()
	return (
		<button
			type='button'
			aria-label='切换主题'
			onClick={toggle}
			data-sfx='toggle'
			className={`site-dock-btn ${className ?? ''}`}
			title={theme === 'dark' ? '切换到亮色模式' : theme === 'sepia' ? '切换到暗色模式' : '切换到纸色模式'}>
			{theme === 'dark' ? (
				<Sun className='h-5 w-5 text-amber-400' />
			) : theme === 'sepia' ? (
				<Moon className='h-5 w-5 text-stone-500' />
			) : (
				<Coffee className='h-5 w-5 text-slate-600' />
			)}
		</button>
	)
}
