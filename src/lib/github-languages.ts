const LANGUAGE_COLORS: Record<string, string> = {
	Python: '#3572A5',
	TypeScript: '#3178c6',
	JavaScript: '#f1e05a',
	Vue: '#41b883',
	'C++': '#f34b7d',
	C: '#555555',
	'C#': '#178600',
	HTML: '#e34c26',
	CSS: '#563d7c',
	Rust: '#dea584',
	Go: '#00ADD8',
	Java: '#b07219',
	'Jupyter Notebook': '#DA5B0B',
	Shell: '#89e051',
	Dockerfile: '#384d54'
}

export function languageColor(language?: string) {
	return (language && LANGUAGE_COLORS[language]) || 'var(--color-secondary)'
}

export function formatStars(count: number) {
	return count >= 1000 ? `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(count)
}
