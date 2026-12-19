import { GitFork, Star } from 'lucide-react'
import { formatStars, languageColor } from '@/lib/github-languages'
import { cn } from '@/lib/utils'

export function RepoCard({
	title,
	subtitle,
	description,
	url,
	language,
	stars = 0,
	pushed,
	fork = false,
	topics = [],
	className
}: {
	title: string
	subtitle?: string
	description?: string
	url: string
	language?: string
	stars?: number
	pushed?: string
	fork?: boolean
	topics?: string[]
	className?: string
}) {
	return (
		<a
			href={url}
			target='_blank'
			rel='noreferrer noopener'
			className={cn(
				'glass-1 glass-gloss group hover:border-brand/40 flex h-full flex-col justify-between gap-5 rounded-2xl p-5 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 motion-reduce:transform-none',
				className
			)}>
			<div className='min-w-0'>
				<div className='flex items-start justify-between gap-3'>
					<div className='min-w-0'>
						<div className='group-hover:text-brand-ink text-[14.5px] leading-[1.45] font-medium transition-colors'>{title}</div>
						{subtitle && <div className='text-secondary mt-0.5 truncate text-[10.5px] opacity-70'>{subtitle}</div>}
					</div>
					{fork && (
						<span className='text-secondary border-border/70 flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] tracking-wide'>
							<GitFork className='h-2.5 w-2.5' />
							fork
						</span>
					)}
				</div>
				{description && <p className='text-secondary mt-2 line-clamp-2 text-[12.5px] leading-[1.75]'>{description}</p>}
				{topics.length > 0 && (
					<div className='mt-3 flex flex-wrap gap-1.5'>
						{topics.slice(0, 3).map(topic => (
							<span key={topic} className='bg-brand/7 text-secondary rounded-full px-2 py-0.5 text-[10px]'>
								{topic}
							</span>
						))}
					</div>
				)}
			</div>
			<div className='text-secondary flex items-center justify-between text-[10.5px] tabular-nums'>
				{language ? (
					<span className='flex items-center gap-1.5'>
						<span className='h-2 w-2 rounded-full' style={{ background: languageColor(language) }} />
						{language}
					</span>
				) : (
					<span />
				)}
				<span className='flex items-center gap-2.5'>
					{stars > 0 && (
						<span className='flex items-center gap-1'>
							<Star className='h-3 w-3' />
							{formatStars(stars)}
						</span>
					)}
					{pushed && <span>{pushed}</span>}
				</span>
			</div>
		</a>
	)
}
