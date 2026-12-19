import { toBase64Utf8, getRef, createTree, createCommit, updateRef, createBlob, readTextFileFromRepo, type TreeItem } from '@/lib/github-client'
import { fileToBase64NoPrefix, hashFileSHA256 } from '@/lib/file-utils'
import { prepareBlogsIndex, countWords } from '@/lib/blog-index'
import { buildTree, leafOf } from '@/lib/categories'
import { getAuthToken } from '@/lib/auth'
import { GITHUB_CONFIG } from '@/consts'
import type { ImageItem } from '../types'
import { getFileExt } from '@/lib/utils'
import { toast } from 'sonner'
import { formatDateTimeLocal } from '../stores/write-store'

export type PushBlogParams = {
	form: {
		slug: string
		title: string
		md: string
		tags: string[]
		date?: string
		summary?: string
		hidden?: boolean
		category?: string
	}
	cover?: ImageItem | null
	images?: ImageItem[]
	mode?: 'create' | 'edit'
	originalSlug?: string | null
}

export async function pushBlog(params: PushBlogParams): Promise<void> {
	const { form, cover, images, mode = 'create', originalSlug } = params

	if (!form?.slug) throw new Error('需要 slug')
	if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(form.slug)) {
		throw new Error('Slug 只能使用字母、数字、下划线或中划线，且以字母或数字开头')
	}

	if (mode === 'edit' && originalSlug && originalSlug !== form.slug) {
		throw new Error('编辑模式下不支持修改 slug，请保持原 slug 不变')
	}

	// 获取认证 token（自动从全局认证状态获取）
	const token = await getAuthToken()

	toast.info('正在校验文章标识...')
	const indexSnapshot = await readTextFileFromRepo(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'public/blogs/index.json', GITHUB_CONFIG.BRANCH)
	let existingItems: Array<{ slug?: string }> = []
	try {
		const parsed = indexSnapshot ? JSON.parse(indexSnapshot) : []
		if (Array.isArray(parsed)) existingItems = parsed
	} catch {
		throw new Error('文章索引损坏，请先在内容体检中确认')
	}
	const existingItem = existingItems.find(item => item?.slug === form.slug)
	if (mode === 'create' && existingItem) {
		throw new Error(`Slug 已被使用：${form.slug}`)
	}
	if (mode === 'edit' && (!existingItem || (originalSlug && originalSlug !== form.slug))) {
		throw new Error('要编辑的文章不存在，或文章标识不一致')
	}

	const rawCategory = (form.category || '').trim()
	let currentCategoryPaths: string[] = []
	let existingCategoryLabels: string[] = []
	if (rawCategory) {
		toast.info('正在读取分类...')
		const categorySnapshot = await readTextFileFromRepo(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, 'public/blogs/categories.json', GITHUB_CONFIG.BRANCH)
		if (categorySnapshot) {
			try {
				const parsed = JSON.parse(categorySnapshot)
				if (Array.isArray(parsed)) {
					currentCategoryPaths = parsed.filter((value: unknown): value is string => typeof value === 'string')
				} else {
					if (Array.isArray(parsed?.paths)) {
						currentCategoryPaths = parsed.paths.filter((value: unknown): value is string => typeof value === 'string')
					} else if (Array.isArray(parsed?.tree)) {
						const walk = (nodes: any[], prefix: string[] = []) => {
							for (const node of nodes) {
								if (!node?.name) continue
								const path = [...prefix, node.name]
								if (node.children?.length) walk(node.children, path)
								else currentCategoryPaths.push(path.join('/'))
							}
						}
						walk(parsed.tree)
					}
					if (Array.isArray(parsed?.categories)) {
						existingCategoryLabels = parsed.categories.filter((value: unknown): value is string => typeof value === 'string')
					}
				}
			} catch {
				throw new Error('分类配置损坏，请先在内容体检中确认')
			}
		}
	}

	// 写作页的分类下拉保存叶子名；优先映射回已有完整路径，避免把「大类/子类」拆成两个新分类。
	const resolvedCategoryPath = rawCategory
		? rawCategory.includes('/')
			? rawCategory
			: currentCategoryPaths.find(path => leafOf(path) === rawCategory) || rawCategory
		: ''
	const categorySegments = resolvedCategoryPath
		.split('/')
		.map(segment => segment.trim())
		.filter(Boolean)
	const canonicalCategoryPath = categorySegments.join('/')
	const categoryLeaf = categorySegments.length ? categorySegments[categorySegments.length - 1] : undefined
	const categoryPath = categorySegments.length > 1 ? categorySegments : undefined

	toast.info('正在获取分支信息...')
	const refData = await getRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`)
	const latestCommitSha = refData.sha

	const basePath = `public/blogs/${form.slug}`
	const commitMessage = mode === 'edit' ? `更新文章: ${form.slug}` : `新增文章: ${form.slug}`

	// collect all local images (content + cover)
	const allLocalImages: Array<{ img: Extract<ImageItem, { type: 'file' }>; id: string }> = []

	// add content images
	for (const img of images || []) {
		if (img.type === 'file') {
			allLocalImages.push({ img, id: img.id })
		}
	}

	// add cover if local
	if (cover?.type === 'file') {
		allLocalImages.push({ img: cover, id: cover.id })
	}

	toast.info('正在准备文件...')

	const uploadedHashes = new Set<string>()
	let mdToUpload = form.md
	let coverPath: string | undefined

	// prepare tree items for all files
	const treeItems: TreeItem[] = []

	// process all images
	if (allLocalImages.length > 0) {
		toast.info('正在上传图片...')
		for (const { img, id } of allLocalImages) {
			const hash = img.hash || (await hashFileSHA256(img.file))
			const ext = getFileExt(img.file.name)
			const filename = `${hash}${ext}`
			const publicPath = `https://raw.githubusercontent.com/${GITHUB_CONFIG.OWNER}/${GITHUB_CONFIG.REPO}/main/public/blogs/${form.slug}/${filename}`

			if (!uploadedHashes.has(hash)) {
				const path = `${basePath}/${filename}`
				const contentBase64 = await fileToBase64NoPrefix(img.file)
				// create blob for image
				const blobData = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, contentBase64, 'base64')
				treeItems.push({
					path,
					mode: '100644',
					type: 'blob',
					sha: blobData.sha
				})
				uploadedHashes.add(hash)
			}

			// replace placeholder in markdown
			const placeholder = `local-image:${id}`
			mdToUpload = mdToUpload.split(`(${placeholder})`).join(`(${publicPath})`)

			// set cover path if this is the cover
			if (cover?.type === 'file' && cover.id === id) {
				coverPath = publicPath
			}
		}
	}

	// handle external cover URL
	if (cover?.type === 'url') {
		coverPath = cover.url
	}

	toast.info('正在创建文件...')

	// create blob for index.md
	const mdBlob = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, toBase64Utf8(mdToUpload), 'base64')
	treeItems.push({
		path: `${basePath}/index.md`,
		mode: '100644',
		type: 'blob',
		sha: mdBlob.sha
	})

	// create blob for config.json
	const dateStr = form.date || formatDateTimeLocal()
	const config = {
		title: form.title,
		tags: form.tags,
		date: dateStr,
		summary: form.summary,
		cover: coverPath,
		hidden: form.hidden,
		category: categoryLeaf,
		categoryPath
	}

	const configBlob = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, toBase64Utf8(JSON.stringify(config, null, 2)), 'base64')
	treeItems.push({
		path: `${basePath}/config.json`,
		mode: '100644',
		type: 'blob',
		sha: configBlob.sha
	})

	// prepare and create blob for blogs index
	const indexJson = await prepareBlogsIndex(
		token,
		GITHUB_CONFIG.OWNER,
		GITHUB_CONFIG.REPO,
		{
			slug: form.slug,
			title: form.title,
			tags: form.tags,
			date: dateStr,
			summary: form.summary,
			cover: coverPath,
			hidden: form.hidden,
			category: categoryLeaf,
			categoryPath,
			words: countWords(form.md)
		},
		GITHUB_CONFIG.BRANCH
	)
	const indexBlob = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, toBase64Utf8(indexJson), 'base64')
	treeItems.push({
		path: 'public/blogs/index.json',
		mode: '100644',
		type: 'blob',
		sha: indexBlob.sha
	})

	// 新文章可能带来新分类；分类文件增量合并，避免覆盖人工维护的空分类
	if (canonicalCategoryPath) {
		toast.info('正在同步分类...')
		const nextPaths = Array.from(new Set([...currentCategoryPaths, canonicalCategoryPath]))
		const tree = buildTree(nextPaths)
		const leaves = Array.from(new Set([...existingCategoryLabels, ...nextPaths.map(leafOf), categoryLeaf].filter(Boolean)))
		const categoriesJson = JSON.stringify({ tree, categories: leaves, paths: nextPaths }, null, 2)
		const categoriesBlob = await createBlob(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, toBase64Utf8(categoriesJson), 'base64')
		treeItems.push({
			path: 'public/blogs/categories.json',
			mode: '100644',
			type: 'blob',
			sha: categoriesBlob.sha
		})
	}

	// create tree
	toast.info('正在创建文件树...')
	const treeData = await createTree(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, treeItems, latestCommitSha)

	// create commit
	toast.info('正在创建提交...')
	const commitData = await createCommit(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, commitMessage, treeData.sha, [latestCommitSha])

	// update branch reference
	toast.info('正在更新分支...')
	await updateRef(token, GITHUB_CONFIG.OWNER, GITHUB_CONFIG.REPO, `heads/${GITHUB_CONFIG.BRANCH}`, commitData.sha)

	toast.success('发布成功！')
}
