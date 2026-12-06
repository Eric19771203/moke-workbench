import { useEffect, useMemo, useRef } from 'react'
import { Tldraw, useEditor, type Editor } from 'tldraw'
import 'tldraw/tldraw.css'
import { getTrack } from '../data/tracks'
import {
  boardIdFromShape,
  highlightBoards,
  normalizeStoryboardOrder,
  seedCanvasIfNeeded,
  zoomToBoard,
} from '../lib/canvasSeed'
import { useCurrentProject, useWorkbench } from '../state/store'

function CanvasBridge() {
  const editor = useEditor()
  const project = useCurrentProject()
  const focus = useWorkbench((s) => s.focus)
  const selectedNodeId = useWorkbench((s) => s.selectedNodeId)
  const focusBoard = useWorkbench((s) => s.focusBoard)
  const lastNonce = useRef<number>(0)
  const seeded = useRef(false)
  const lastCanvasBoard = useRef<string | null>(null)

  useEffect(() => {
    if (seeded.current) return
    seedCanvasIfNeeded(editor)
    seeded.current = true
    const first = project ? getTrack(project.track).nodes[0] : null
    if (first) highlightBoards(editor, first.boardId, first.secondaryBoardIds)
  }, [editor, project])

  useEffect(() => {
    if (!focus) return
    const node = project
      ? getTrack(project.track).nodes.find((item) => item.id === (focus.nodeId ?? selectedNodeId))
      : undefined
    highlightBoards(editor, focus.boardId, node?.secondaryBoardIds)
    lastCanvasBoard.current = focus.boardId
    if (focus.source === 'sidebar' && focus.nonce !== lastNonce.current) {
      lastNonce.current = focus.nonce
      zoomToBoard(editor, focus.boardId)
    }
  }, [editor, focus, project, selectedNodeId])

  useEffect(() => {
    const handleSelection = () => {
      const ids = editor.getSelectedShapeIds()
      if (ids.length === 0) return
      const boardId = boardIdFromShape(editor, ids[0])
      if (boardId && boardId !== lastCanvasBoard.current) {
        lastCanvasBoard.current = boardId
        focusBoard(boardId, 'canvas')
      }
    }
    const unsub = editor.store.listen(handleSelection, { source: 'user', scope: 'document' })
    const unsubSession = editor.store.listen(handleSelection, { source: 'user', scope: 'session' })
    return () => {
      unsub()
      unsubSession()
    }
  }, [editor, focusBoard])

  useEffect(() => {
    let timer: number | undefined
    const unsub = editor.store.listen(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => normalizeStoryboardOrder(editor), 120)
    }, { source: 'user', scope: 'document' })
    return () => {
      unsub()
      window.clearTimeout(timer)
    }
  }, [editor])

  return null
}

export function WorkbenchCanvas() {
  const project = useCurrentProject()
  const licenseKey = useMemo(() => {
    const key = import.meta.env.VITE_TLDRAW_LICENSE_KEY
    return typeof key === 'string' && key.trim() ? key.trim() : undefined
  }, [])

  if (!project) return null

  return (
    <div className="canvas-host">
      <Tldraw
        persistenceKey={`moke-workbench-canvas-${project.id}`}
        licenseKey={licenseKey}
        colorScheme="dark"
        locale="zh-cn"
        onMount={(editor: Editor) => {
          seedCanvasIfNeeded(editor)
        }}
      >
        <CanvasBridge />
      </Tldraw>
    </div>
  )
}
