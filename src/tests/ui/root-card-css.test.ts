/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/styles/global.css', 'utf8')

function ruleFor(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`${escaped}\\s*\\{(?<body>[^}]*)\\}`))
  return match?.groups?.body ?? ''
}

describe('root card CSS', () => {
  it('lets project card content show without truncating', () => {
    const rootRule = ruleFor('.root-card')
    const topRule = ruleFor('.root-card__top')
    const titleRule = ruleFor('.root-card__title')
    const progressRule = ruleFor('.root-progress')
    const progressTextRule = ruleFor('.root-progress .truncate')

    expect(rootRule).toContain('width: fit-content')
    expect(rootRule).toContain('min-width: 240px')
    expect(rootRule).toContain('max-width: min(360px, calc(100vw - 48px))')
    expect(topRule).toContain('min-width: 0')
    expect(titleRule).toContain('display: block')
    expect(titleRule).toContain('overflow: visible')
    expect(titleRule).toContain('text-overflow: clip')
    expect(titleRule).toContain('white-space: normal')
    expect(titleRule).toContain('overflow-wrap: anywhere')
    expect(progressRule).toContain('flex-wrap: wrap')
    expect(progressTextRule).toContain('overflow: visible')
    expect(progressTextRule).toContain('text-overflow: clip')
    expect(progressTextRule).toContain('white-space: normal')
  })

  it('uses category accent variables for tree node colors', () => {
    const branchRule = ruleFor('.branch-card')
    const selectedBranchRule = ruleFor('.branch-card.selected')
    const nodeIconRule = ruleFor('.node-icon')
    const leafRule = ruleFor('.leaf-card')
    const focalTitleRule = ruleFor('.focal-title')

    expect(branchRule).toContain('border-color: var(--node-border')
    expect(nodeIconRule).toContain('background: var(--node-accent-soft')
    expect(nodeIconRule).toContain('color: var(--node-accent')
    expect(leafRule).toContain('border-left: 4px solid var(--node-accent')
    expect(focalTitleRule).toContain('color: var(--node-accent-deep')
    expect(selectedBranchRule).toContain('var(--node-accent')
  })
})
