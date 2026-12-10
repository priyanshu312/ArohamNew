import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from './msw/server'

describe('test harness', () => {
  it('serves fake API responses through MSW', async () => {
    server.use(http.get('*/api/ping', () => HttpResponse.json({ ok: true })))
    const res = await fetch('http://localhost:5050/api/ping')
    expect(await res.json()).toEqual({ ok: true })
  })
})
