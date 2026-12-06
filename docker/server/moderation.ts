import fs from 'node:fs/promises'
import http from 'node:http'
import https from 'node:https'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import type { Config } from './config'
import { publicTarget } from './security'
import { WebError } from '../../shared/web-errors'

const execute = promisify(execFile)
const IMAGE_LIMIT = 4 * 1024 * 1024
const MEDIA_FORMATS = 'mov,matroska,webm,mpegts,mpeg,mpegvideo,avi,flv,ogg,asf'
// 修改模型或采样规则时递增，旧成品不能借用过期审核结论。
export const MODERATION_POLICY = 'openai-frames-v1'
export const moderationPolicy = (config: Config['moderation']) => `${MODERATION_POLICY}:${config.frames}:${config.threshold}`
const unavailable = (seconds = 60) => new WebError('moderation-unavailable', '内容审核暂时不可用，请稍后重试', seconds)

/** 只有性相关类别触发本站规则；暴力等其他分类不在本次策略内。 */
export function checkModerationResponse(value: any, threshold: number) {
  if (!Array.isArray(value?.results) || value.results.length === 0) throw unavailable()
  for (const result of value.results) {
    const score = result?.category_scores?.sexual
    if (typeof result?.categories?.sexual !== 'boolean' || typeof result.categories['sexual/minors'] !== 'boolean' || typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1) throw unavailable()
    if (result.categories.sexual || result.categories['sexual/minors'] === true || score >= threshold) {
      throw new WebError('content-blocked', '本站不提供成人内容下载')
    }
  }
}

/** 取每个等分区间的中点，避免只检查开头、结尾或信任网页标出的时长。 */
export function sampleTimes(duration: number, count: number, frameDuration = 0) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(frameDuration) || frameDuration < 0 || !Number.isInteger(count) || count < 1 || count > 32) throw unavailable()
  return Array.from({ length: count }, (_, index) => Math.min(duration * (index + 0.5) / count, Math.max(0, duration - frameDuration)))
}

function imageType(data: Buffer) {
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'
  if (data.subarray(0, 6).toString() === 'GIF87a' || data.subarray(0, 6).toString() === 'GIF89a') return 'image/gif'
  if (data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP') return 'image/webp'
  throw unavailable()
}

/** 每次跳转重新验证公网地址，并固定 DNS 结果，不能把封面抓取变成内网代理。 */
async function thumbnail(input: string, signal: AbortSignal, redirects = 0): Promise<Buffer> {
  signal.throwIfAborted()
  let abort = () => {}
  const stopped = new Promise<never>((_resolve, reject) => {
    abort = () => reject(unavailable())
    signal.addEventListener('abort', abort, { once: true })
  })
  let target: Awaited<ReturnType<typeof publicTarget>>
  try { target = await Promise.race([publicTarget(input), stopped]) }
  finally { signal.removeEventListener('abort', abort) }
  const { url, address } = target
  return new Promise((resolve, reject) => {
    const request = (url.protocol === 'https:' ? https : http).get(url, {
      signal, agent: false, lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, [{ address, family: 4 }])
        else callback(null, address, 4)
      },
      headers: { Accept: 'image/*', 'Accept-Encoding': 'identity' },
    }, response => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode || 0)) {
        response.destroy()
        if (!response.headers.location || redirects >= 3) { reject(unavailable()); return }
        resolve(thumbnail(new URL(response.headers.location, url).href, signal, redirects + 1)); return
      }
      if (response.statusCode !== 200 || Number(response.headers['content-length']) > IMAGE_LIMIT || response.headers['content-encoding'] && response.headers['content-encoding'] !== 'identity') {
        response.destroy(); reject(unavailable()); return
      }
      const chunks: Buffer[] = []; let size = 0
      response.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > IMAGE_LIMIT) response.destroy(unavailable())
        else chunks.push(chunk)
      })
      response.on('end', () => resolve(Buffer.concat(chunks)))
      response.on('error', reject)
      response.on('aborted', () => reject(unavailable()))
    })
    request.on('error', reject)
  })
}

type Input = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }

/** 全站共用实例；只缓存内容散列和通过结论，不保存图片、标题或上游响应。 */
export class ContentModeration {
  private active = 0
  private waiters = new Set<() => void>()
  private retryAt = 0
  private passed = new Map<string, number>()
  constructor(private config: Config['moderation']) {}
  private async enter(signal?: AbortSignal) {
    signal?.throwIfAborted()
    if (this.active < 2) { this.active++; return }
    if (this.waiters.size >= 32) throw unavailable(5)
    await new Promise<void>((resolve, reject) => {
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); this.waiters.delete(wake) }
      const wake = () => { cleanup(); this.active++; resolve() }
      const abort = () => { cleanup(); reject(unavailable()) }
      const timer = setTimeout(abort, 20000)
      this.waiters.add(wake)
      signal?.addEventListener('abort', abort, { once: true })
      if (signal?.aborted) abort()
    })
  }
  private async review(text: string, images: Buffer[], signal?: AbortSignal) {
    if (!this.config.enabled) return
    const input: Input[] = text ? [{ type: 'text', text }] : []
    for (const image of images) {
      if (!image.length || image.length > IMAGE_LIMIT) throw unavailable()
      input.push({ type: 'image_url', image_url: { url: `data:${imageType(image)};base64,${image.toString('base64')}` } })
    }
    if (!input.length) throw unavailable()
    const payload = JSON.stringify({ model: 'omni-moderation-latest', input })
    const key = createHash('sha256').update(payload).digest('hex')
    if ((this.passed.get(key) || 0) > Date.now()) return
    if (this.retryAt > Date.now()) throw unavailable(Math.ceil((this.retryAt - Date.now()) / 1000))
    await this.enter(signal)
    try {
      if ((this.passed.get(key) || 0) > Date.now()) return
      if (this.retryAt > Date.now()) throw unavailable(Math.ceil((this.retryAt - Date.now()) / 1000))
      const response = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST', redirect: 'error', signal: AbortSignal.any([AbortSignal.timeout(20000), ...(signal ? [signal] : [])]),
        headers: { Authorization: 'Bearer ' + this.config.apiKey, 'Content-Type': 'application/json' }, body: payload,
      })
      if (response.status === 429) {
        const header = response.headers.get('retry-after') || ''
        const delay = /^\d+(\.\d+)?$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now()
        const seconds = Number.isFinite(delay) ? Math.min(86400, Math.max(1, Math.ceil(delay / 1000))) : 60
        this.retryAt = Date.now() + seconds * 1000
        await response.body?.cancel()
        throw unavailable(seconds)
      }
      if (!response.ok) { await response.body?.cancel(); throw unavailable() }
      checkModerationResponse(await response.json(), this.config.threshold)
      signal?.throwIfAborted()
      this.passed.delete(key); this.passed.set(key, Date.now() + 20 * 60000)
      while (this.passed.size > 256) this.passed.delete(this.passed.keys().next().value!)
    } catch (error) { throw error instanceof WebError ? error : unavailable() }
    finally { this.active--; this.waiters.values().next().value?.() }
  }
  async checkSource(info: { title?: string; description?: string; thumbnail?: string }) {
    if (!this.config.enabled) return
    try {
      const text = [info.title, info.description].filter(Boolean).join('\n').slice(0, 12000)
      // 先拦文本，命中后无需向外发送封面。
      if (text) await this.review(text, [])
      if (info.thumbnail) await this.review('', [await thumbnail(info.thumbnail, AbortSignal.timeout(10000))])
      else if (!text) throw unavailable()
    } catch (error) { throw error instanceof WebError ? error : unavailable() }
  }
  async checkFile(file: string, mode: string, signal: AbortSignal) {
    if (!this.config.enabled) return
    try {
      signal.throwIfAborted()
      if (mode === 'subtitle') {
        const stat = await fs.stat(file)
        if (stat.size > 1024 * 1024) throw unavailable()
        const text = await fs.readFile(file, 'utf8')
        if (!text.trim()) throw unavailable()
        for (let offset = 0; offset < text.length; offset += 12000) await this.review(text.slice(offset, offset + 12000), [], signal)
        return
      }
      // 该模型不支持音频；音频任务仍须通过来源标题和封面审核。
      if (mode === 'audio') return
      const probe = await execute('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file,pipe', '-format_whitelist', MEDIA_FORMATS, '-select_streams', 'v:0', '-show_entries', 'format=duration:stream=avg_frame_rate,duration', '-of', 'json', file], { signal, timeout: 15000, maxBuffer: 1024 * 1024 })
      const info = JSON.parse(probe.stdout), stream = info.streams?.[0]
      const duration = Number(stream?.duration) > 0 ? Number(stream.duration) : Number(info.format?.duration)
      const [numerator, denominator] = String(stream?.avg_frame_rate || '0/0').split('/').map(Number)
      // 不把采样点落在最后一帧之后；极短视频也必须能取得有效图片。
      const frameDuration = numerator > 0 && denominator > 0 ? denominator / numerator : Math.min(1, duration)
      const times = sampleTimes(duration, this.config.frames, frameDuration)
      for (const time of times) {
        const frame = await execute('ffmpeg', ['-nostdin', '-v', 'error', '-threads', '1', '-protocol_whitelist', 'file,pipe', '-format_whitelist', MEDIA_FORMATS, '-ss', (Math.floor(time * 1000) / 1000).toFixed(3), '-i', file, '-map', '0:v:0', '-frames:v', '1', '-vf', 'scale=640:640:force_original_aspect_ratio=decrease', '-pix_fmt', 'yuvj420p', '-f', 'image2pipe', '-vcodec', 'mjpeg', 'pipe:1'], { signal, timeout: 15000, maxBuffer: IMAGE_LIMIT, encoding: 'buffer' })
        await this.review('', [frame.stdout], signal)
      }
    } catch (error) { throw error instanceof WebError ? error : unavailable() }
  }
}

/** 启用审核后，旧文件必须重新解析下载；不能通过旧链接或 Range 绕过。 */
export function canDeliver(config: Pick<Config, 'moderation'>, job: { status: string; moderationPolicy?: string }) {
  return job.status === 'completed' && (!config.moderation.enabled || job.moderationPolicy === moderationPolicy(config.moderation))
}
