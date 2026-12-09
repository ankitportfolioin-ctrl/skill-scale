import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'E-Books | NextSkills',
  description: 'Browse practical NextSkills e-books on AI, careers, data skills, freelancing and small business in India.',
  alternates: { canonical: '/ebooks' },
  openGraph: {
    title: 'E-Books | NextSkills',
    description: 'Browse practical NextSkills e-books on AI, careers, data skills, freelancing and small business in India.',
    type: 'website',
  },
}

export default function EbooksLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
