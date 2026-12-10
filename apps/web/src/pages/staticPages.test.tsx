import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AboutPage } from './AboutPage'
import { DisclaimerPage } from './DisclaimerPage'
import { NotFoundPage } from './NotFoundPage'
import { PrivacyPolicyPage } from './PrivacyPolicyPage'

const at = (ui: React.ReactNode, path = '/') => render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>)

describe('static pages', () => {
  it('About shows our real figures and the four founders, not the placeholders', () => {
    at(<AboutPage />)
    expect(screen.queryByText(/2\.1M/)).toBeNull()
    expect(screen.queryByText(/1\.2 lakh/)).toBeNull()
    expect(screen.queryByText('Founder name')).toBeNull()
    expect(screen.queryByText(/5 minutes are free/)).toBeNull()
    expect(screen.getByText('happy customers')).toBeInTheDocument()
    for (const name of ['Vandana Singh', 'Manish Dhiman', 'Madan Mohan Singh', 'Priyanshu Agarwal']) expect(screen.getByText(name)).toBeInTheDocument()
    expect(screen.getByText('Co-founder & Chief Executive Officer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Talk to an astrologer/ })).toHaveAttribute('href', '/consult')
    expect(screen.getByRole('link', { name: /Apply as an astrologer/ })).toHaveAttribute('href', '/auth?role=astrologer&tab=signup')
  })

  it('policy pages list every policy and mark the current one', () => {
    at(<DisclaimerPage />, '/disclaimer')
    const nav = screen.getByRole('navigation', { name: 'Policies' })
    expect(within(nav).getAllByRole('link').map(a => a.getAttribute('href'))).toEqual(['/terms', '/privacy', '/returns', '/shipping', '/disclaimer'])
    expect(within(nav).getByRole('link', { name: 'Disclaimer' })).toHaveClass('on')
  })

  it('the privacy policy keeps its wording in the new layout', () => {
    at(<PrivacyPolicyPage />, '/privacy')
    expect(screen.getByText('Last updated 22 July 2026')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Information We Collect/ })).toBeInTheDocument()
  })

  it('404 offers home and opens the site search', () => {
    const opened = vi.fn()
    window.addEventListener('ish:open-search', opened)
    at(<NotFoundPage />)
    expect(screen.getByRole('link', { name: /Back to home/ })).toHaveAttribute('href', '/')
    fireEvent.click(screen.getByRole('button', { name: 'Search the site' }))
    expect(opened).toHaveBeenCalled()
    expect(screen.queryByRole('link', { name: 'Book a puja' })).toBeNull()
  })
})
