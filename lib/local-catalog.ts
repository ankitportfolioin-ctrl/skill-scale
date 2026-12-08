import type { Product } from '@/lib/cms/content'

const series = [
  {
    prefix: 'ai-job-hunt',
    category: 'AI & Career',
    title: 'The AI Job Hunt Playbook (India)',
    parts: [
      ['Position Yourself', 'Resume, LinkedIn and Naukri profiles that get read.'],
      ['Build Proof', 'Projects, portfolios and AI-assisted evidence that stands out.'],
      ['Apply With AI', 'Applications, interviews and follow-up without sounding generic.'],
    ],
  },
  {
    prefix: 'prompting-for-work',
    category: 'AI & Prompting',
    title: 'Prompting for Work',
    parts: [
      ['Better Prompts', 'A practical starting point for useful AI at work.'],
      ['Reliable Outputs', 'Make AI answers clearer, safer and easier to check.'],
      ['Repeatable Systems', 'Turn good prompts into dependable workflows.'],
    ],
  },
  {
    prefix: 'excel-sql-ai',
    category: 'Data Skills',
    title: 'Excel & SQL with AI',
    parts: [
      ['Start With Data', 'Build confidence with the fundamentals that matter.'],
      ['Analyze Faster', 'Ask better questions and turn raw data into decisions.'],
      ['Automate Reports', 'Build repeatable analysis without the busywork.'],
    ],
  },
  {
    prefix: 'freelancing-india',
    category: 'Freelancing',
    title: 'Freelancing From India',
    parts: [
      ['Find Your Niche', 'Choose a service people will pay for.'],
      ['Win Better Projects', 'Proposals, pricing and trust signals that convert.'],
      ['Deliver & Grow', 'Build repeat work, referrals and a calmer business.'],
    ],
  },
  {
    prefix: 'ai-small-business',
    category: 'AI for Business',
    title: 'AI for Small Business Owners',
    parts: [
      ['Find the Leverage', 'Spot the work AI can improve first.'],
      ['Build Simple Systems', 'Practical automations for everyday operations.'],
      ['Grow With AI', 'Measure what works and scale with confidence.'],
    ],
  },
] as const

export const LOCAL_PREVIEW_PRODUCTS: Product[] = series.flatMap((bookSeries) =>
  bookSeries.parts.map(([partTitle, description], index) => {
    const part = index + 1
    const slug = `${bookSeries.prefix}-part-${part}`
    return {
      id: `preview-${slug}`,
      slug,
      title: `${bookSeries.title}: ${partTitle}`,
      creator: 'NextSkills',
      category: bookSeries.category,
      shortDescription: description,
      description: `${description} This practical NextSkills guide is being prepared for release with India-relevant examples and clear, step-by-step exercises.`,
      price: 0,
      compareAtPrice: null,
      rating: 0,
      reviews: 0,
      sales: 0,
      inventory: null,
      format: 'DRM-free PDF · ePub planned',
      image: `/covers/${bookSeries.prefix}-part${part}-cover.png`,
      imageAlt: `${bookSeries.title}, ${partTitle}, Part ${part} of 3 book cover`,
      badge: 'Coming Soon',
      portrait: true,
      featured: part === 1,
      published: true,
      license: 'Personal use',
      requirements: 'PDF reader when released',
      features: ['Practical step-by-step guidance', 'India-relevant examples', 'DRM-free digital edition planned'],
    } satisfies Product
  }),
)
