import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type WheelEvent,
} from 'react'
import {
  centerTreeCameraOnWorldBounds,
  clampTreeScale,
  computeTreeFitTransform,
  measureNodeWorldBounds,
  panTreeCamera,
  resetForestCanvasScroll,
  shouldApplyNodeCenterAfterFit,
  zoomTreeCameraAtPoint,
  type TreeCamera,
  type TreeNodeCenterSource,
} from '../utils/tree-layout'

function getNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export function ForestCanvas({
  children,
  resetKey,
  fitRequestKey,
  onBackgroundClick,
}: {
  children: ReactNode
  resetKey?: string | null
  fitRequestKey?: string | number | null
  onBackgroundClick?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnimatingCamera, setIsAnimatingCamera] = useState(false)
  const [camera, setCamera] = useState<TreeCamera>({ scale: 1, offsetX: 0, offsetY: 0 })
  const fitScaleRef = useRef(1)
  const cameraRef = useRef(camera)
  const startPosRef = useRef({ x: 0, y: 0 })
  const cameraStartRef = useRef<TreeCamera>({ scale: 1, offsetX: 0, offsetY: 0 })
  const dragMovedRef = useRef(false)
  const lastWholeTreeFitAtRef = useRef(0)
  const cameraAnimationTimerRef = useRef<number | null>(null)

  const computeFit = useCallback(() => {
    const container = containerRef.current
    const content = contentRef.current
    if (!container || !content) return null

    const fit = computeTreeFitTransform({
      viewportWidth: container.clientWidth,
      viewportHeight: container.clientHeight,
      contentWidth: content.scrollWidth,
      contentHeight: content.scrollHeight,
    })
    fitScaleRef.current = fit.scale
    return fit
  }, [])

  const fitToViewport = useCallback(() => {
    resetForestCanvasScroll(containerRef.current)
    const fit = computeFit()
    if (fit) {
      lastWholeTreeFitAtRef.current = getNow()
      setIsAnimatingCamera(true)
      setCamera(fit)
      if (cameraAnimationTimerRef.current !== null) window.clearTimeout(cameraAnimationTimerRef.current)
      cameraAnimationTimerRef.current = window.setTimeout(() => {
        cameraAnimationTimerRef.current = null
        setIsAnimatingCamera(false)
      }, 260)
    }
  }, [computeFit])

  useEffect(() => {
    cameraRef.current = camera
  }, [camera])

  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const fit = computeFit()
      if (!fit) return
      setCamera((current) => {
        const scale = clampTreeScale(current.scale, fit.scale)
        return scale === current.scale ? current : { ...current, scale }
      })
    })
    if (containerRef.current) observer.observe(containerRef.current)
    if (contentRef.current) observer.observe(contentRef.current)
    return () => observer.disconnect()
  }, [computeFit, resetKey])

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(fitToViewport)
    return () => window.cancelAnimationFrame(frame)
  }, [fitToViewport, resetKey, fitRequestKey])

  useEffect(
    () => () => {
      if (cameraAnimationTimerRef.current !== null) {
        window.clearTimeout(cameraAnimationTimerRef.current)
      }
    },
    [],
  )

  useEffect(() => {
    const centerNode = (event: Event) => {
      const customEvent = event as CustomEvent<{
        taskId?: string
        behavior?: ScrollBehavior
        source?: TreeNodeCenterSource
        requestedAt?: number
      }>
      const taskId = customEvent.detail?.taskId
      if (!taskId || !containerRef.current) return
      resetForestCanvasScroll(containerRef.current)

      if (
        !shouldApplyNodeCenterAfterFit({
          source: customEvent.detail?.source,
          requestedAt: customEvent.detail?.requestedAt,
          lastWholeTreeFitAt: lastWholeTreeFitAtRef.current,
          now: getNow(),
        })
      ) {
        return
      }

      const content = contentRef.current
      const node = content?.querySelector<HTMLElement>(`[data-task-id="${taskId}"]`)
      if (!content || !node) return
      const nodeBounds = measureNodeWorldBounds(node, content)
      if (!nodeBounds) return

      const current = cameraRef.current

      setIsAnimatingCamera(customEvent.detail?.behavior !== 'auto')
      setCamera(
        centerTreeCameraOnWorldBounds({
          camera: current,
          bounds: nodeBounds,
          viewportWidth: containerRef.current.clientWidth,
          viewportHeight: containerRef.current.clientHeight,
        }),
      )
      if (cameraAnimationTimerRef.current !== null) window.clearTimeout(cameraAnimationTimerRef.current)
      cameraAnimationTimerRef.current = window.setTimeout(() => {
        cameraAnimationTimerRef.current = null
        setIsAnimatingCamera(false)
      }, 320)
    }

    window.addEventListener('workforest:center-node', centerNode)
    return () => window.removeEventListener('workforest:center-node', centerNode)
  }, [])

  const isTrueBackgroundTarget = (target: EventTarget) => {
    const element = target as HTMLElement
    return !element.closest('.trunk-pill, .pill-node, .focal-card, .dock-card, .closed-pill, button, input, textarea, select')
  }

  const handleMouseDown = (e: MouseEvent) => {
    if (!containerRef.current || !isTrueBackgroundTarget(e.target)) {
      return
    }

    setIsDragging(true)
    dragMovedRef.current = false
    startPosRef.current = { x: e.clientX, y: e.clientY }
    cameraStartRef.current = camera
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return
    const dx = e.clientX - startPosRef.current.x
    const dy = e.clientY - startPosRef.current.y
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      dragMovedRef.current = true
    }
    setIsAnimatingCamera(false)
    setCamera(panTreeCamera(cameraStartRef.current, dx, dy))
  }

  const handleMouseUp = (event: MouseEvent) => {
    const wasDragging = isDragging
    setIsDragging(false)
    if (wasDragging && !dragMovedRef.current && isTrueBackgroundTarget(event.target)) {
      onBackgroundClick?.()
    }
  }

  const handleWheel = (event: WheelEvent) => {
    if (!containerRef.current) return
    event.preventDefault()

    const rect = containerRef.current.getBoundingClientRect()
    const pointerX = event.clientX - rect.left
    const pointerY = event.clientY - rect.top
    const zoomFactor = event.deltaY < 0 ? 1.08 : 0.92
    setIsAnimatingCamera(true)
    setCamera(
      zoomTreeCameraAtPoint({
        camera,
        pointerX,
        pointerY,
        zoomFactor,
        fitScale: fitScaleRef.current,
      }),
    )
    if (cameraAnimationTimerRef.current !== null) window.clearTimeout(cameraAnimationTimerRef.current)
    cameraAnimationTimerRef.current = window.setTimeout(() => {
      cameraAnimationTimerRef.current = null
      setIsAnimatingCamera(false)
    }, 140)
  }

  return (
    <div
      ref={containerRef}
      className="forest-canvas"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => setIsDragging(false)}
      onWheel={handleWheel}
      onDoubleClick={(event) => {
        if (isTrueBackgroundTarget(event.target)) {
          fitToViewport()
        }
      }}
      style={{ cursor: isDragging ? 'grabbing' : undefined }}
    >
      <div
        className="forest-canvas__fit-stage"
        data-camera-animating={isAnimatingCamera ? 'true' : undefined}
        style={{
          transform: `translate(${camera.offsetX}px, ${camera.offsetY}px) scale(${camera.scale})`,
          transformOrigin: 'top left',
        }}
      >
        <div
          ref={contentRef}
          className="forest-canvas__content"
          style={{
            minWidth: 'max-content',
            minHeight: 'max-content',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
