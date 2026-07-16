import { useCallback, useEffect, useRef, useState } from 'react'
import {
  buildWorldConnectorPaths,
  measureTreeNodeBounds,
  treeConnectorPathsEqual,
  type TreeConnectorPath,
} from '../utils/tree-layout'
import { useNodeRegistry, useNodeRevision } from './node-refs'

interface TreeConnectorLayerProps {
  parentChildMap: Map<string, string[]>
  depthMap: Map<string, number>
  activePathIds: Set<string>
  closedTaskIds: Set<string>
  animationKey: string
  flowKey: string
}


export function TreeConnectorLayer({
  parentChildMap,
  depthMap,
  activePathIds,
  closedTaskIds,
  animationKey,
  flowKey,
}: TreeConnectorLayerProps) {
  const { getNodeRefs } = useNodeRegistry()
  const revision = useNodeRevision()
  const [paths, setPaths] = useState<TreeConnectorPath[]>([])
  const svgRef = useRef<SVGSVGElement>(null)
  const frameRef = useRef<number | null>(null)

  const calculatePaths = useCallback(() => {
    const svg = svgRef.current
    const worldRoot = svg?.parentElement
    if (!svg || !worldRoot) return

    const nodeBounds = measureTreeNodeBounds(getNodeRefs(), worldRoot)
    const nextPaths = buildWorldConnectorPaths({
      nodeBounds,
      parentChildMap,
      depthMap,
      activePathIds,
      closedTaskIds,
    })
    setPaths((current) => (treeConnectorPathsEqual(current, nextPaths) ? current : nextPaths))
  }, [activePathIds, closedTaskIds, depthMap, getNodeRefs, parentChildMap])

  const scheduleCalculation = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
    }

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null
      calculatePaths()
    })
  }, [calculatePaths])

  useEffect(() => {
    scheduleCalculation()

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
      }
    }
  }, [activePathIds, animationKey, closedTaskIds, parentChildMap, revision, scheduleCalculation])

  useEffect(() => {
    const svg = svgRef.current
    const target = svg?.parentElement
    if (!target) return

    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(scheduleCalculation)
    resizeObserver?.observe(target)
    getNodeRefs().forEach((element) => resizeObserver?.observe(element))
    window.addEventListener('resize', scheduleCalculation)
    target.addEventListener('animationend', scheduleCalculation)
    target.addEventListener('transitionend', scheduleCalculation)

    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', scheduleCalculation)
      target.removeEventListener('animationend', scheduleCalculation)
      target.removeEventListener('transitionend', scheduleCalculation)
    }
  }, [getNodeRefs, revision, scheduleCalculation])

  const activeFlowPaths = paths.filter((path) => path.isActive && !path.isClosed)

  return (
    <svg ref={svgRef} className="tree-svg-overlay" aria-hidden="true">
      <g>
        {paths.map((path) => (
          <path
            key={path.id}
            className={`tree-path depth-${Math.min(path.depth, 2)}${path.isActive ? ' active-path' : ''}${path.isClosed ? ' closed-path' : ''}`}
            d={path.d}
            strokeWidth={path.isActive ? 3 : path.strokeWidth}
          />
        ))}
      </g>
      <g key={flowKey}>
        {activeFlowPaths.map((path) => (
          <path key={path.id} className="tree-path-flow active-flow" d={path.d} />
        ))}
      </g>
    </svg>
  )
}
