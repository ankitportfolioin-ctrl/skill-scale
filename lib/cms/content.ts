export interface Product {
  id: string
  slug: string
  title: string
  creator: string
  category: string
  shortDescription: string
  description: string
  price: number
  compareAtPrice: number | null
  rating: number
  reviews: number
  sales: number
  inventory: number | null
  format: string
  image: string
  imageAlt: string
  badge: string
  portrait: boolean
  featured: boolean
  published: boolean
  license: string
  requirements: string
  features: string[]
}

export interface Category {
  id: string
  name: string
  label: string
  description: string
}

export interface StatItem {
  id: string
  value: string
  label: string
}

export interface ReviewItem {
  id: string
  quote: string
  name: string
  role: string
  initials: string
  rating: number
}

export interface LinkItem {
  id: string
  label: string
  href: string
}

export interface InfoItem {
  id: string
  title: string
  detail: string
}

export interface FooterColumn {
  id: string
  title: string
  links: LinkItem[]
}

export interface SiteContent {
  site: {
    brandName: string
    logoMark: string
    currency: string
    searchPlaceholder: string
    seoTitle: string
    seoDescription: string
  }
  announcement: {
    enabled: boolean
    text: string
  }
  navigation: LinkItem[]
  hero: {
    eyebrow: string
    title: string
    accent: string
    picksEyebrow: string
    description: string
    primaryCta: string
    primaryHref: string
    secondaryCta: string
    secondaryHref: string
    picksTitle: string
    picksRating: string
    buildersText: string
    bullets: string[]
    featuredProductIds: string[]
  }
  assurances: InfoItem[]
  categorySection: {
    eyebrow: string
    title: string
    description: string
  }
  productSection: {
    eyebrow: string
    title: string
    description: string
    emptyTitle?: string
    emptyDescription?: string
  }
  whySection: {
    eyebrow: string
    title: string
    description: string
    cta: string
    ctaHref: string
  }
  benefits: InfoItem[]
  newsletter: {
    eyebrow: string
    title: string
    description: string
    placeholder: string
    button: string
    successTitle: string
    successText: string
  }
  categories: Category[]
  stats: StatItem[]
  reviewSection: {
    eyebrow: string
    title: string
    description: string
  }
  reviews: ReviewItem[]
  products: Product[]
  footer: {
    description: string
    email: string
    supportEmail: string
    copyright: string
    tagline: string
    legalNote: string
    socialLinks: LinkItem[]
    columns: FooterColumn[]
  }
}

export const defaultContent: SiteContent = {
  site: {
    brandName: 'NextSkills',
    logoMark: 'SS',
    currency: '₹',
    searchPlaceholder: 'Search e-books, topics, authors...',
    seoTitle: 'NextSkills — Practical E-Books on AI, Careers and Freelancing',
    seoDescription: 'Practical DRM-free PDF e-books on AI at work, job search, data skills, freelancing and small business, with examples for India.',
  },
  announcement: {
    enabled: false,
    text: 'DRM-free PDF downloads, straight after checkout.',
  },
  navigation: [
    { id: 'nav-1', label: 'E-Books', href: '/ebooks' },
    { id: 'nav-2', label: 'Blog', href: '/blog' },
    { id: 'nav-3', label: 'About', href: '/about' },
  ],
  hero: {
    eyebrow: 'Practical e-books for work in India',
    title: 'Practical guides for working with AI.',
    accent: 'Careers, data, freelancing and small business.',
    picksEyebrow: 'Our books',
    description: 'Short, step-by-step e-books with examples for the Indian market. Every series has three parts, so you can start small.',
    primaryCta: 'Browse the books',
    primaryHref: '/ebooks',
    secondaryCta: 'About NextSkills',
    secondaryHref: '/about',
    picksTitle: 'Start here',
    picksRating: '',
    buildersText: '',
    bullets: [
      'Instant download after checkout',
      'DRM-free PDF, readable on any device',
      'Three parts per series, buy only what you need',
      '7-day refund window for missing, corrupted or incorrect files',
    ],
    featuredProductIds: ['ss-ai-job-hunt-p1', 'ss-prompting-for-work-p1', 'ss-freelancing-india-p1'],
  },
  assurances: [
    { id: 'assure-1', title: '100% DRM-Free', detail: 'Read on Kindle, iPad, Kobo, or Remarkable with zero lock-in.' },
    { id: 'assure-2', title: 'Lifetime Updates', detail: 'Get free edition upgrades and code bugfixes delivered automatically.' },
    { id: 'assure-3', title: '7-Day Guarantee', detail: 'Contact us within seven days if a file is missing, corrupted, incorrect or charged twice.' },
    { id: 'assure-4', title: 'Direct Author Royalties', detail: '80%+ proceeds go directly to independent writers and technical creators.' },
  ],
  categorySection: {
    eyebrow: 'Curated Categories',
    title: 'Explore Knowledge by Discipline',
    description: 'Find battle-tested playbooks, architecture patterns, and foundational guides curated by senior practitioners.',
  },
  productSection: {
    eyebrow: 'Featured Releases',
    title: 'Staff Picks & Best Sellers',
    description: 'Our most read and highest-rated technical publications and manuals.',
    emptyTitle: 'No e-books found',
    emptyDescription: 'Try changing your search keywords or filter selection.',
  },
  whySection: {
    eyebrow: 'The NextSkills Difference',
    title: 'Why Readers Choose Our Independent Imprint',
    description: 'We reject bloated 600-page textbooks filled with generic theory. Every guide delivers razor-sharp clarity and practical application.',
    cta: 'Learn Our Story',
    ctaHref: '/about',
  },
  benefits: [
    { id: 'ben-1', title: 'Actionable From Page One', detail: 'Real architectures, configuration recipes, and verified case studies without fluff.' },
    { id: 'ben-2', title: 'Code-Companion Repos', detail: 'Every technical book includes GitHub repositories with passing CI workflows.' },
    { id: 'ben-3', title: 'Reader-First Typography', detail: 'Meticulously crafted font pairings, optical baseline alignment, and e-ink optimizations.' },
  ],
  newsletter: {
    eyebrow: 'Stay Ahead of the Curve',
    title: 'Get Free Sample Chapters & Weekly Release Notes',
    description: 'Join 18,000+ engineers, product architects, and designers receiving our monthly book recommendations.',
    placeholder: 'Enter your work email...',
    button: 'Subscribe Free',
    successTitle: 'You are subscribed!',
    successText: 'Check your inbox for a free preview bundle of our top three releases.',
  },
  categories: [
    { id: 'cat-1', name: 'AI & Career', label: 'AI & Career', description: 'Practical job-search and career guides for an AI-shaped workplace.' },
    { id: 'cat-2', name: 'AI & Prompting', label: 'AI & Prompting', description: 'Clear prompting and dependable AI workflows for everyday work.' },
    { id: 'cat-3', name: 'Data Skills', label: 'Data Skills', description: 'Excel, SQL and AI-assisted analysis for confident decisions.' },
    { id: 'cat-4', name: 'Freelancing', label: 'Freelancing', description: 'Practical playbooks for building an independent service business from India.' },
    { id: 'cat-5', name: 'AI for Business', label: 'AI for Business', description: 'Simple, practical ways for small businesses to use AI.' },
  ],
  stats: [
    { id: 'stat-1', value: '42,000+', label: 'E-Books Downloaded' },
    { id: 'stat-2', value: '99.4%', label: 'Reader Satisfaction' },
    { id: 'stat-3', value: '100%', label: 'DRM-Free Sovereignty' },
    { id: 'stat-4', value: '₹3.2Cr+', label: 'Paid to Indie Writers' },
  ],
  reviewSection: {
    eyebrow: 'Reader Testimonials',
    title: 'Loved by Technical Teams & Solo Builders',
    description: 'See why staff engineers, tech leads, and curious creators read NextSkills publications.',
  },
  reviews: [
    {
      id: 'rev-1',
      quote: 'Architecting Multi-Agent AI Systems saved our team at least two months of architectural false starts. Truly top-tier.',
      name: 'Elena Rostova',
      role: 'Staff ML Engineer at VectorCore',
      initials: 'ER',
      rating: 5,
    },
    {
      id: 'rev-2',
      quote: 'Zero DRM, beautiful typography on my Kindle Scribe, and the accompanying GitHub repo worked on the first try.',
      name: 'Marcus Chen',
      role: 'Principal Architect at FinStack',
      initials: 'MC',
      rating: 5,
    },
    {
      id: 'rev-3',
      quote: 'The design tokens guide gave our whole agency a shared vocabulary. Our design-to-code velocity doubled within weeks.',
      name: 'Sarah Jenkins',
      role: 'Head of Product Design at StudioNord',
      initials: 'SJ',
      rating: 5,
    },
  ],
  products: [],
  footer: {
    description: 'NextSkills is an independent digital imprint dedicated to 100% DRM-free e-books, actionable engineering manuals, and craft mastery.',
    email: 'ankit.portfolio.in@gmail.com',
    supportEmail: 'ankit.portfolio.in@gmail.com',
    copyright: '© 2025 NextSkills All rights reserved.',
    tagline: 'Crafted with precision for sovereign readers.',
    legalNote: 'DRM-free files may be copied freely onto your personal devices for personal use.',
    socialLinks: [
      { id: 'soc-1', label: 'GitHub', href: 'https://github.com' },
      { id: 'soc-2', label: 'X (Twitter)', href: 'https://x.com' },
      { id: 'soc-3', label: 'RSS Feed', href: '/feed.xml' },
    ],
    columns: [
      {
        id: 'col-1',
        title: 'Catalog',
        links: [
          { id: 'cl-1', label: 'All E-Books', href: '/ebooks' },
          { id: 'cl-2', label: 'Technical Guides', href: '/ebooks?genre=Technical+Guides' },
          { id: 'cl-3', label: 'AI & Prompting', href: '/ebooks?genre=AI+%26+Prompting' },
          { id: 'cl-4', label: 'Design Tokens', href: '/ebooks?genre=Design+%26+Tokens' },
        ],
      },
      {
        id: 'col-2',
        title: 'Resources',
        links: [
          { id: 'cl-5', label: 'Author Journal & Blog', href: '/blog' },
          { id: 'cl-6', label: 'About Our Imprint', href: '/about' },
          { id: 'cl-7', label: 'DRM-Free Manifesto', href: '/about#drm-free' },
          { id: 'cl-8', label: 'Reader Support', href: 'mailto:ankit.portfolio.in@gmail.com' },
        ],
      },
      {
        id: 'col-3',
        title: 'Publishing',
        links: [
          { id: 'cl-9', label: 'Write for NextSkills', href: '/about#authors' },
          { id: 'cl-10', label: 'Editorial Guidelines', href: '/about' },
          { id: 'cl-11', label: 'Admin Workspace', href: '/admin' },
        ],
      },
    ],
  },
}

export function cloneContent<T>(content: T): T {
  return JSON.parse(JSON.stringify(content))
}

export function validateContent(content: SiteContent): string[] {
  const errors: string[] = []
  if (!content.site.brandName) errors.push('Brand name is required.')
  if (!content.products.length) errors.push('At least one product is required.')
  return errors
}
