import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

const k = vi.hoisted(() => ({ m: {} as any }))
vi.mock('@/features/kundli', async orig => ({
  ...(await orig<typeof import('@/features/kundli')>()),
  useKundli: () => k.m,
}))
vi.mock('@/config/features', async orig => ({ ...(await orig<any>()), FEATURE_KUNDLI: true }))

const { KundliPage } = await import('./KundliPage')
const { KundliBand } = await import('./home/KundliBand')
const { FOOTER_COLUMNS } = await import('@/components/site/SiteFooter')

const model = (over = {}) => ({
  signedIn: true, signIn: vi.fn(), status: null, statusLoading: false, statusError: false, retryStatus: vi.fn(),
  form: { name: 'Asha', gender: 'Male', date: '', time: '', place: '', pick: null }, setField: vi.fn(),
  suggestions: [], searching: false, searchFailed: false, choosePlace: vi.fn(),
  loading: false, progress: 'Finding your place of birth…', error: '', file: null, downloadAgain: vi.fn(), submit: vi.fn(),
  ...over,
})
const show = (over = {}) => { k.m = model(over); return render(<MemoryRouter><KundliPage /></MemoryRouter>) }

describe('free Kundli page', () => {
  it('signed out: what is in the report and a sign-in button, no form', () => {
    show({ signedIn: false })
    expect(screen.getByText(/Vimshottari and Yogini dasha/)).toBeTruthy()
    expect(screen.queryByLabelText('Place of birth')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Sign in to get your free Kundli/ }))
    expect(k.m.signIn).toHaveBeenCalled()
  })

  it('signed in: the form fills in and submits', () => {
    show()
    fireEvent.change(screen.getByLabelText('Place of birth'), { target: { value: 'Pune' } })
    expect(k.m.setField).toHaveBeenCalledWith('place', 'Pune')
    fireEvent.click(screen.getByRole('radio', { name: 'Female' }))
    expect(k.m.setField).toHaveBeenCalledWith('gender', 'Female')
    fireEvent.click(screen.getByRole('button', { name: /Make my free Kundli/ }))
    expect(k.m.submit).toHaveBeenCalled()
  })

  it('place suggestions: picking one, then a tick with the place', () => {
    const m = { label: 'Varanasi, Uttar Pradesh, India', lat: 25.3, lon: 83 }
    show({ form: { name: 'Asha', gender: 'Male', date: '', time: '', place: 'Vara', pick: null }, suggestions: [m] })
    fireEvent.click(screen.getByRole('button', { name: 'Varanasi, Uttar Pradesh, India' }))
    expect(k.m.choosePlace).toHaveBeenCalledWith(m)
    show({ form: { name: 'Asha', gender: 'Male', date: '', time: '', place: m.label, pick: m } })
    expect(screen.getByText('✓ Varanasi, Uttar Pradesh, India')).toBeTruthy()
  })

  it('shows the error from the server', () => {
    show({ error: "We couldn't find that place." })
    expect(screen.getByRole('alert').textContent).toMatch(/couldn't find that place/)
  })

  it('while it works: progress, and no form to submit twice', () => {
    show({ loading: true, progress: 'Drawing your charts and dasha timelines…' })
    expect(screen.getByText('Drawing your charts and dasha timelines…')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Make my free Kundli/ })).toBeNull()
  })

  it('ready: download again', () => {
    show({ file: { url: 'blob:x', name: 'Kundli-Asha.pdf' }, status: 'done' })
    fireEvent.click(screen.getByRole('button', { name: 'Download again' }))
    expect(k.m.downloadAgain).toHaveBeenCalled()
  })

  it('already made on this account: no form, and where to ask', () => {
    show({ status: 'done' })
    expect(screen.getByText("You've made your free Kundli")).toBeTruthy()
    expect(screen.getByText('support@ishavya.com')).toBeTruthy()
    expect(screen.queryByLabelText('Place of birth')).toBeNull()
  })
})

describe('ways in', () => {
  it('home band links to the page', () => {
    render(<MemoryRouter><KundliBand /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Make my Kundli/ }).getAttribute('href')).toBe('/kundli')
  })

  it('footer link, when the feature is on', () => {
    const links = FOOTER_COLUMNS.flatMap(c => c.links)
    expect(links.find(l => l.to === '/kundli')).toMatchObject({ label: 'Free Kundli', show: true })
  })
})
