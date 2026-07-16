import { describe, expect, it } from 'vitest'
import { reorderTaskIds } from '../../utils/active-leaf-order'

describe('active leaf drag ordering', () => {
  it('moves the active task id to the over task id position', () => {
    expect(reorderTaskIds(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
  })

  it('leaves order unchanged when the drag target is invalid', () => {
    const order = ['a', 'b', 'c']

    expect(reorderTaskIds(order, 'a', null)).toBe(order)
    expect(reorderTaskIds(order, 'missing', 'b')).toBe(order)
    expect(reorderTaskIds(order, 'a', 'missing')).toBe(order)
  })
})
