import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admin — NextSkills',
  description: 'Browser-local NextSkills content workspace.',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
