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
		<a href={url} target='_blank' rel='noreferrer noopener' className={cn('x-repo glass-1 group flex h-full flex-col justify-between gap-5 p-5', className)}>
			<div className='x-repo__body min-w-0'>
				<div className='x-repo__head'>
					<div className='x-repo__copy min-w-0'>
						<h3 className='x-repo__title'>{title}</h3>
						{subtitle && <p className='x-repo__subtitle'>{subtitle}</p>}
					</div>
					{fork && (
						<span className='ink-chip x-repo__fork'>
							<GitFork className='h-2.5 w-2.5' />
							fork
						</span>
					)}
				</div>
				{description && <p className='x-repo__desc'>{description}</p>}
				{topics.length > 0 && (
					<div className='x-repo__topics'>
						{topics.slice(0, 3).map(topic => (
							<span key={topic} className='ink-chip'>
								{topic}
							</span>
						))}
					</div>
				)}
			</div>
			<div className='x-repo__meta'>
				{language ? (
					<span className='x-repo__lang'>
						<span className='x-repo__lang-dot' style={{ background: languageColor(language) }} />
						{language}
					</span>
				) : (
					<span />
				)}
				<span className='x-repo__stats'>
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
