import { createShapeId, toRichText, type Editor, type TLDefaultColorStyle, type TLShapeId } from 'tldraw'
import { BOARD_DEFS, type BoardId } from '../types'

export const BOARD_SHAPE_ID: Record<BoardId, TLShapeId> = {
  reference: createShapeId('moke-board-reference'),
  bible: createShapeId('moke-board-bible'),
  storyboard: createShapeId('moke-board-storyboard'),
  continuity: createShapeId('moke-board-continuity'),
  assets: createShapeId('moke-board-assets'),
  ledger: createShapeId('moke-board-ledger'),
}

const LAYOUT: Record<BoardId, { x: number; y: number; w: number; h: number; color: TLDefaultColorStyle }> = {
  reference: { x: 0, y: 0, w: 1600, h: 980, color: 'orange' },
  bible: { x: 1760, y: 0, w: 1600, h: 980, color: 'violet' },
  storyboard: { x: 0, y: 1160, w: 3360, h: 900, color: 'blue' },
  continuity: { x: 0, y: 2240, w: 1600, h: 980, color: 'green' },
  assets: { x: 1760, y: 2240, w: 1600, h: 980, color: 'yellow' },
  ledger: { x: 0, y: 3400, w: 3360, h: 900, color: 'red' },
}

const SHOT_COUNT = 8

function note(
  editor: Editor,
  opts: {
    id: string
    parentId: TLShapeId
    x: number
    y: number
    text: string
    color?: TLDefaultColorStyle
    meta?: Record<string, string | number | boolean>
  },
) {
  editor.createShape({
    id: createShapeId(opts.id),
    type: 'note',
    x: opts.x,
    y: opts.y,
    parentId: opts.parentId,
    props: {
      color: opts.color ?? 'grey',
      richText: toRichText(opts.text),
    },
    meta: opts.meta ?? {},
  })
}

function geoCard(
  editor: Editor,
  opts: {
    id: string
    parentId: TLShapeId
    x: number
    y: number
    w: number
    h: number
    text: string
    color?: TLDefaultColorStyle
    meta?: Record<string, string | number | boolean>
  },
) {
  editor.createShape({
    id: createShapeId(opts.id),
    type: 'geo',
    x: opts.x,
    y: opts.y,
    parentId: opts.parentId,
    props: {
      geo: 'rectangle',
      w: opts.w,
      h: opts.h,
      color: opts.color ?? 'grey',
      fill: 'semi',
      dash: 'solid',
      size: 's',
      font: 'sans',
      align: 'start',
      verticalAlign: 'start',
      richText: toRichText(opts.text),
    },
    meta: opts.meta ?? {},
  })
}

export function seedCanvasIfNeeded(editor: Editor): void {
  if (editor.getShape(BOARD_SHAPE_ID.reference)) return

  editor.run(() => {
    for (const def of BOARD_DEFS) {
      const box = LAYOUT[def.id]
      editor.createShape({
        id: BOARD_SHAPE_ID[def.id],
        type: 'frame',
        x: box.x,
        y: box.y,
        props: {
          w: box.w,
          h: box.h,
          name: def.name,
          color: box.color,
        },
        meta: { boardId: def.id, kind: 'moke-board' },
      })
    }

    const reference = BOARD_SHAPE_ID.reference
    const zones: { id: string; title: string; hint: string; color: TLDefaultColorStyle; x: number; y: number }[] = [
      { id: 'zone-lens', title: '镜头参考', hint: '构图、景别、机位。每张只承担这一个职责。', color: 'blue', x: 40, y: 80 },
      { id: 'zone-motion', title: '动作参考', hint: '运动路径、接触、时机。', color: 'green', x: 420, y: 80 },
      { id: 'zone-material', title: '材质与光影', hint: '表面、光学、照明。', color: 'orange', x: 800, y: 80 },
      { id: 'zone-avoid', title: '避免方向', hint: '明确不走的风格或错误参考。', color: 'red', x: 1180, y: 80 },
    ]
    for (const zone of zones) {
      geoCard(editor, {
        id: `ref-${zone.id}`,
        parentId: reference,
        x: zone.x,
        y: zone.y,
        w: 340,
        h: 780,
        color: zone.color,
        text: `${zone.title}\n\n${zone.hint}\n\n把参考放到此区。`,
        meta: { boardId: 'reference', kind: 'zone' },
      })
    }

    const bible = BOARD_SHAPE_ID.bible
    const bibleCards = [
      { id: 'medium', title: '媒介域', text: '真人摄影 / 日式动画等媒介约定。' },
      { id: 'family', title: '审美族', text: '高可辨识的视觉家族，而不是单张好看。' },
      { id: 'light', title: '材质与光影', text: '电影级光影如何服务主视觉，而不是压过它。' },
      { id: 'forbid', title: '禁止漂移', text: '后续生成不得滑向的风格与错误方向。' },
    ]
    bibleCards.forEach((card, i) => {
      geoCard(editor, {
        id: `bible-${card.id}`,
        parentId: bible,
        x: 40 + (i % 2) * 760,
        y: 80 + Math.floor(i / 2) * 420,
        w: 720,
        h: 380,
        color: 'violet',
        text: `${card.title}\n\n${card.text}`,
        meta: { boardId: 'bible', kind: 'bible-card' },
      })
    })

    const storyboard = BOARD_SHAPE_ID.storyboard
    geoCard(editor, {
      id: 'storyboard-legend',
      parentId: storyboard,
      x: 40,
      y: 40,
      w: 3280,
      h: 80,
      color: 'blue',
      text: '分镜带按从左到右的时间顺序排列。拖动镜头卡后会按横向位置重新编号，请保持时间顺序。',
      meta: { boardId: 'storyboard', kind: 'legend' },
    })
    for (let i = 0; i < SHOT_COUNT; i += 1) {
      geoCard(editor, {
        id: `shot-${String(i + 1).padStart(2, '0')}`,
        parentId: storyboard,
        x: 40 + i * 410,
        y: 160,
        w: 380,
        h: 660,
        color: 'light-blue',
        text: shotLabel(i),
        meta: { boardId: 'storyboard', kind: 'shot', shotIndex: i },
      })
    }

    const continuity = BOARD_SHAPE_ID.continuity
    const buckets = [
      { id: 'must', title: '必须保持', text: '身份、关键道具类属、世界规则。第三方应能按清单复核。' },
      { id: 'may', title: '允许变化', text: '本片允许演进的状态，需写清变化条件。' },
      { id: 'explore', title: '本轮探索', text: '这一轮只试验的变量，不要悄悄变成新的不变量。' },
    ]
    buckets.forEach((bucket, i) => {
      geoCard(editor, {
        id: `cont-${bucket.id}`,
        parentId: continuity,
        x: 40 + i * 510,
        y: 80,
        w: 490,
        h: 800,
        color: 'green',
        text: `${bucket.title}\n\n${bucket.text}`,
        meta: { boardId: 'continuity', kind: 'bucket' },
      })
    })

    const assets = BOARD_SHAPE_ID.assets
    for (let i = 0; i < 6; i += 1) {
      geoCard(editor, {
        id: `asset-slot-${i + 1}`,
        parentId: assets,
        x: 40 + (i % 3) * 510,
        y: 80 + Math.floor(i / 3) * 420,
        w: 490,
        h: 380,
        color: 'yellow',
        text: `资产槽 ${i + 1}\n\n命名、来源、版本、所属镜头。\n不执行外部包脚本。`,
        meta: { boardId: 'assets', kind: 'slot', slot: i + 1 },
      })
    }

    const ledger = BOARD_SHAPE_ID.ledger
    note(editor, {
      id: 'ledger-note',
      parentId: ledger,
      x: 40,
      y: 80,
      color: 'red',
      text: '正式的提示词、参考职责、模型设置、版本、评审与采用决定写在右侧「生产台账」。画布上只放对照卡，避免把画布变成不可缩放的文档页。',
      meta: { boardId: 'ledger', kind: 'note' },
    })
    for (let i = 0; i < 4; i += 1) {
      geoCard(editor, {
        id: `ledger-card-${i + 1}`,
        parentId: ledger,
        x: 280 + i * 760,
        y: 80,
        w: 720,
        h: 700,
        color: 'light-red',
        text: `版本对照 ${i + 1}\n\n提示词摘要：\n参考职责：\n设置 / 种子：\n评审：\n决定：待定`,
        meta: { boardId: 'ledger', kind: 'version-card' },
      })
    }
  })
}

function shotLabel(index: number): string {
  const n = String(index + 1).padStart(2, '0')
  return `镜 ${n}\n\n景别：\n机位：\n镜头功能：\n状态交接：\n\n提示词六段稍后写在台账。`
}

function isShotShape(meta: Record<string, unknown> | undefined): boolean {
  return meta?.kind === 'shot'
}

function retitleShot(richText: unknown, index: number): unknown {
  const label = `镜 ${String(index + 1).padStart(2, '0')}`
  const raw = JSON.stringify(richText)
  const next = raw.replace(/镜 \d{2}/, label)
  if (next === raw) return richText
  try {
    return JSON.parse(next) as unknown
  } catch {
    return richText
  }
}

export function normalizeStoryboardOrder(editor: Editor): void {
  const parent = BOARD_SHAPE_ID.storyboard
  if (!editor.getShape(parent)) return
  const shots = editor
    .getCurrentPageShapes()
    .filter((shape) => shape.parentId === parent && isShotShape(shape.meta as Record<string, unknown>))
    .sort((a, b) => a.x - b.x || a.y - b.y)

  shots.forEach((shape, index) => {
    if (shape.type !== 'geo') return
    const currentIndex = shape.meta.shotIndex
    const rich = (shape.props as { richText?: unknown }).richText
    const nextRich = retitleShot(rich, index)
    if (currentIndex === index && nextRich === rich) return
    editor.updateShape({
      id: shape.id,
      type: 'geo',
      meta: { ...shape.meta, shotIndex: index },
      props: nextRich === rich ? undefined : { richText: nextRich as ReturnType<typeof toRichText> },
    })
  })
}

export function zoomToBoard(editor: Editor, boardId: BoardId): void {
  const id = BOARD_SHAPE_ID[boardId]
  const bounds = editor.getShapePageBounds(id)
  if (!bounds) return
  editor.zoomToBounds(bounds, { animation: { duration: 240 }, inset: 48 })
  editor.select(id)
}

export function highlightBoards(editor: Editor, primary: BoardId, secondary: BoardId[] = []): void {
  const active = new Set<BoardId>([primary, ...secondary])
  editor.run(() => {
    for (const def of BOARD_DEFS) {
      const id = BOARD_SHAPE_ID[def.id]
      const shape = editor.getShape(id)
      if (!shape) continue
      const opacity = active.has(def.id) ? 1 : 0.45
      if (shape.opacity === opacity) continue
      editor.updateShape({ id, type: 'frame', opacity })
    }
  }, { history: 'ignore' })
}

export function boardIdFromShape(editor: Editor, shapeId: TLShapeId): BoardId | null {
  let current = editor.getShape(shapeId)
  while (current) {
    const boardId = current.meta?.boardId
    if (typeof boardId === 'string' && boardId in BOARD_SHAPE_ID) {
      return boardId as BoardId
    }
    if (!current.parentId || current.parentId.startsWith('page:')) break
    current = editor.getShape(current.parentId as TLShapeId)
  }
  return null
}
