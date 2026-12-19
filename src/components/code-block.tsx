'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { playSound } from '@/lib/sound-effects'

type CodeBlockProps = {
	children: React.ReactNode
	code: string
}

export function CodeBlock({ children, code }: CodeBlockProps) {
	const [copied, setCopied] = useState(false)

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
			playSound('success')
			setTimeout(() => setCopied(false), 2000)
		} catch (error) {
			playSound('error')
			console.error('Failed to copy code:', error)
		}
	}

	return (
		<div className='code-block-wrapper'>
			<button type='button' onClick={handleCopy} data-sfx='none' className='code-block-copy-btn' aria-label='Copy code'>
				{copied ? <Check size={16} /> : <Copy size={16} />}
			</button>
			{children}
		</div>
	)
}
