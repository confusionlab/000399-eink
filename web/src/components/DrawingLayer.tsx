import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { CANVAS_HEIGHT, CANVAS_WIDTH, DRAW_RESOLUTION, ERASER_WIDTH, PEN_WIDTH } from '../lib/canvas'

export type Tool = 'pen' | 'eraser'
type StrokePoint = { x: number; y: number; mx: number; my: number }

type Props = {
  canvasRef: RefObject<HTMLCanvasElement | null>
  active: boolean
  tool: Tool
  color: string
  scale: number // screen px per canvas unit
}

/** Freehand layer that sits above images and text. Erasing only affects strokes. */
export function DrawingLayer({ canvasRef, active, tool, color, scale }: Props) {
  const last = useRef<StrokePoint | null>(null)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)

  function point(e: PointerEvent<HTMLCanvasElement> | globalThis.PointerEvent) {
    const rect = canvasRef.current!.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH * DRAW_RESOLUTION,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT * DRAW_RESOLUTION,
    }
  }

  function setupStroke(ctx: CanvasRenderingContext2D) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = (tool === 'pen' ? PEN_WIDTH : ERASER_WIDTH) * DRAW_RESOLUTION
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.globalCompositeOperation = tool === 'pen' ? 'source-over' : 'destination-out'
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    if (!active || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const ctx = canvasRef.current!.getContext('2d')!
    const p = point(e)
    setupStroke(ctx)
    // A dot, so a single tap leaves a mark (or erases a spot).
    ctx.beginPath()
    ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    last.current = { x: p.x, y: p.y, mx: p.x, my: p.y }
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (tool === 'eraser' && e.pointerType !== 'touch') setCursor({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY })
    if (!last.current) return
    const ctx = canvasRef.current!.getContext('2d')!
    setupStroke(ctx)
    const events = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = point(ev)
      const prev: StrokePoint = last.current
      // Smooth with quadratic curves through segment midpoints.
      const mx = (prev.x + p.x) / 2
      const my = (prev.y + p.y) / 2
      ctx.beginPath()
      ctx.moveTo(prev.mx, prev.my)
      ctx.quadraticCurveTo(prev.x, prev.y, mx, my)
      ctx.stroke()
      last.current = { x: p.x, y: p.y, mx, my }
    }
  }

  function endStroke() {
    if (last.current) {
      const ctx = canvasRef.current!.getContext('2d')!
      setupStroke(ctx)
      const { x, y, mx, my } = last.current
      ctx.beginPath()
      ctx.moveTo(mx, my)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    last.current = null
  }

  const eraserSize = ERASER_WIDTH * scale
  return (
    <>
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH * DRAW_RESOLUTION}
        height={CANVAS_HEIGHT * DRAW_RESOLUTION}
        className="absolute inset-0 size-full touch-none"
        style={{
          pointerEvents: active ? 'auto' : 'none',
          cursor: active ? (tool === 'pen' ? 'crosshair' : 'none') : undefined,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onPointerLeave={() => setCursor(null)}
      />
      {active && tool === 'eraser' && cursor && (
        <div
          className="pointer-events-none absolute rounded-full border border-stone-500 bg-white/40"
          style={{
            width: eraserSize,
            height: eraserSize,
            left: cursor.x - eraserSize / 2,
            top: cursor.y - eraserSize / 2,
          }}
        />
      )}
    </>
  )
}
