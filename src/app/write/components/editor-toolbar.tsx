'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
	Bold,
	Italic,
	Strikethrough,
	Code,
	SquareCode,
	Heading1,
	Heading2,
	Heading3,
	Quote,
	List,
	ListOrdered,
	ListChecks,
	Minus,
	Link2,
	Table,
	ChevronDown,
	FileText,
	MousePointerClick
} from 'lucide-react'
import { MD_TEMPLATES, type MdTemplate } from '@/lib/md-templates'
import type { MdAction } from '@/lib/md-insert'

type Props = {
	onAction: (action: MdAction) => void
	onTemplate: (tpl: MdTemplate) => void
	words: number
	savedAt: string | null
}

type Btn = { action: MdAction; icon: React.ReactNode; title: string }

const GROUP_1: Btn[] = [
	{ action: 'h1', icon: <Heading1 className='h-4 w-4' />, title: '一级标题' },
	{ action: 'h2', icon: <Heading2 className='h-4 w-4' />, title: '二级标题' },
	{ action: 'h3', icon: <Heading3 className='h-4 w-4' />, title: '三级标题' }
]

const GROUP_2: Btn[] = [
	{ action: 'bold', icon: <Bold className='h-4 w-4' />, title: '加粗 (Ctrl+B)' },
	{ action: 'italic', icon: <Italic className='h-4 w-4' />, title: '斜体 (Ctrl+I)' },
	{ action: 'strike', icon: <Strikethrough className='h-4 w-4' />, title: '删除线' },
	{ action: 'code', icon: <Code className='h-4 w-4' />, title: '行内代码' },
	{ action: 'codeblock', icon: <SquareCode className='h-4 w-4' />, title: '代码块' }
]

const GROUP_3: Btn[] = [
	{ action: 'quote', icon: <Quote className='h-4 w-4' />, title: '引用' },
	{ action: 'ul', icon: <List className='h-4 w-4' />, title: '无序列表' },
	{ action: 'ol', icon: <ListOrdered className='h-4 w-4' />, title: '有序列表' },
	{ action: 'task', icon: <ListChecks className='h-4 w-4' />, title: '任务清单' }
]

const GROUP_4: Btn[] = [
	{ action: 'link', icon: <Link2 className='h-4 w-4' />, title: '链接 (Ctrl+K)' },
	{ action: 'table', icon: <Table className='h-4 w-4' />, title: '表格' },
	{ action: 'divider', icon: <Minus className='h-4 w-4' />, title: '分割线' }
]

const MENU_WIDTH = 288

export function EditorToolbar({ onAction, onTemplate, words, savedAt }: Props) {
	const [open, setOpen] = useState(false)
	const [mounted, setMounted] = useState(false)
	const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

	const triggerRef = useRef<HTMLButtonElement>(null)
	const menuRef = useRef<HTMLDivElement>(null)
	const [focusedIndex, setFocusedIndex] = useState(-1)

	useEffect(() => setMounted(true), [])

	// 以触发器为基准算固定定位坐标：不被父级裁切，也不超出视口
	const measure = useCallback(() => {
		const btn = triggerRef.current
		if (!btn) return
		const r = btn.getBoundingClientRect()
		const gap = 6
		const margin = 12
		const h = menuRef.current?.offsetHeight || 300
		const vh = window.innerHeight
		const vw = window.innerWidth

		let top = r.bottom + gap
		// 下方放不下就翻到上方
		if (top + h > vh - margin) {
			const above = r.top - gap - h
			top = above >= margin ? above : Math.max(margin, vh - h - margin)
		}
		const left = Math.min(Math.max(margin, r.left), Math.max(margin, vw - MENU_WIDTH - margin))
		setPos({ top, left })
	}, [])

	useLayoutEffect(() => {
		if (open) measure()
		else setPos(null)
	}, [open, measure])

	// 拿到真实高度后再校正一次（向上翻转依赖实际高度）
	useEffect(() => {
		if (open && menuRef.current) measure()
	}, [open, measure])

	useEffect(() => {
		if (!open) return
		setFocusedIndex(0)

		const onDown = (e: MouseEvent) => {
			const t = e.target as Node
			if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return
			setOpen(false)
		}
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setOpen(false)
				triggerRef.current?.focus()
				return
			}

			if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End' && event.key !== 'Enter' && event.key !== ' ') {
				return
			}

			event.preventDefault()
			if (event.key === 'Home') {
				setFocusedIndex(0)
				return
			}
			if (event.key === 'End') {
				setFocusedIndex(MD_TEMPLATES.length - 1)
				return
			}
			if (event.key === 'ArrowDown') {
				setFocusedIndex(index => Math.min(MD_TEMPLATES.length - 1, index + 1))
				return
			}
			if (event.key === 'ArrowUp') {
				setFocusedIndex(index => Math.max(0, index - 1))
				return
			}

			onTemplate(MD_TEMPLATES[focusedIndex])
			setOpen(false)
			triggerRef.current?.focus()
		}
		// fixed 浮层不随滚动移动，一旦滚动就收起
		const onScroll = () => setOpen(false)

		document.addEventListener('mousedown', onDown)
		document.addEventListener('keydown', onKey)
		window.addEventListener('scroll', onScroll, true)
		window.addEventListener('resize', onScroll)
		return () => {
			document.removeEventListener('mousedown', onDown)
			document.removeEventListener('keydown', onKey)
			window.removeEventListener('scroll', onScroll, true)
			window.removeEventListener('resize', onScroll)
		}
	}, [open, focusedIndex, onTemplate])

	const renderGroup = (items: Btn[]) => (
		<div className='x-dock-group'>
			{items.map(b => (
				<button
					key={b.action}
					type='button'
					title={b.title}
					onMouseDown={e => e.preventDefault()}
					onClick={() => onAction(b.action)}
					className='x-editor-dock__btn'>
					{b.icon}
				</button>
			))}
		</div>
	)

	const menu = (
		<div ref={menuRef} role='menu' tabIndex={-1} style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: MENU_WIDTH }} className='x-template-menu'>
			<div className='x-template-head'>预设模板</div>
			<div className='scrollbar-none max-h-[min(60vh,360px)] overflow-y-auto py-1'>
				{MD_TEMPLATES.map((tpl, index) => (
					<button
						key={tpl.id}
						type='button'
						role='menuitem'
						onMouseDown={event => event.preventDefault()}
						onMouseEnter={() => setFocusedIndex(index)}
						onFocus={() => setFocusedIndex(index)}
						onClick={() => {
							onTemplate(tpl)
							setOpen(false)
							triggerRef.current?.focus()
						}}
						className={`x-template-item ${index === focusedIndex ? 'is-focused' : ''}`}>
						<strong>{tpl.name}</strong>
						<span>{tpl.hint}</span>
					</button>
				))}
			</div>
		</div>
	)

	return (
		<div className='x-editor-dock'>
			{renderGroup(GROUP_1)}
			<span className='x-dock-rule' />
			{renderGroup(GROUP_2)}
			<span className='x-dock-rule' />
			{renderGroup(GROUP_3)}
			<span className='x-dock-rule' />
			{renderGroup(GROUP_4)}

			<span className='x-dock-rule' />

			{/* 预设模板 */}
			<button
				ref={triggerRef}
				type='button'
				aria-haspopup='menu'
				aria-expanded={open}
				onMouseDown={e => e.preventDefault()}
				onClick={() => setOpen(v => !v)}
				className='x-editor-dock__trigger'>
				<FileText className='h-4 w-4' />
				模板
				<ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
			</button>

			{mounted && open && createPortal(menu, document.body)}

			<div className='x-editor-dock__stats'>
				<span className='x-dock-hint'>
					<MousePointerClick className='h-3 w-3' />
					拖拽插图
				</span>
				<span className='ink-chip x-dock-chip'>{words} 字</span>
				{savedAt && (
					<span className='ink-chip x-dock-chip' data-active='true'>
						草稿已存 {savedAt}
					</span>
				)}
			</div>
		</div>
	)
}
