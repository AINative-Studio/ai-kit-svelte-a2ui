/**
 * In-memory blog post content. This is what makes the pages SEO-safe:
 * the post title/body are rendered as plain server-side HTML (visible
 * in view-source, no WebSocket involved), while only the comments
 * section below each post is A2UI-driven.
 */
export interface BlogPost {
  slug: string
  title: string
  body: string
}

export const POSTS: BlogPost[] = [
  {
    slug: 'hello-a2ui',
    title: 'Hello, A2UI',
    body: 'A2UI lets an agent describe a UI as data instead of code. This post is plain server-rendered HTML - only the comment form below is agent-generated.',
  },
  {
    slug: 'building-with-svelte-5',
    title: 'Building with Svelte 5',
    body: 'Svelte 5 runes make the A2UI renderer compact: components react to agent-pushed data model updates the same way they react to any other state change.',
  },
]

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug)
}
