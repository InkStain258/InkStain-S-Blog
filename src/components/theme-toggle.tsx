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
			data-label='换色'
			className={`x-dock__btn site-dock-btn ${className ?? ''}`}
			title={theme === 'dark' ? '切换到亮色模式' : theme === 'sepia' ? '切换到暗色模式' : '切换到纸色模式'}>
			{theme === 'dark' ? (
				<Sun className='h-[17px] w-[17px]' />
			) : theme === 'sepia' ? (
				<Moon className='h-[17px] w-[17px]' />
			) : (
				<Coffee className='h-[17px] w-[17px]' />
			)}
			<span className='x-dock__char' aria-hidden>
				色
			</span>
		</button>
	)
}
