/**
 * "Inside our workspace" gallery.
 * To use real photos: drop them in public/assets/workspace/ and set `src` (e.g. '/assets/workspace/studio.jpg').
 * Items without a `src` show a tidy placeholder tile.
 */
export type WorkspaceItem = { title: string; text: string; src?: string }

export const workspaceCopy = {
  eyebrow: 'Inside Expert',
  title: 'Where your brand gets made',
  highlight: 'brand',
  intro: 'Design, sampling, branding and packing happen under one roof in Thiruverkadu, Chennai. Hover or tap a photo to see what happens there.',
  points: ['In-house design studio', 'Sampling and quality checks', 'Branding and packing line'],
}

export const workspaceItems: WorkspaceItem[] = [
  { title: 'Design studio', text: 'Artwork, mock-ups and brand-fit checks before anything is produced.' },
  { title: 'Sample room', text: 'Physical samples you can approve before the full order is made.' },
  { title: 'Branding floor', text: 'Printing, embroidery, engraving and embossing with your logo.' },
  { title: 'Quality desk', text: 'Every piece inspected against the approved sample.' },
  { title: 'Packing line', text: 'Kits assembled, packed and labelled for each recipient.' },
  { title: 'Product wall', text: 'Hundreds of gifts and merchandise options to choose from.' },
  { title: 'Meeting room', text: 'Where our team plans your order with you, in person or online.' },
  { title: 'Dispatch', text: 'Bulk and doorstep deliveries across Tamil Nadu and India.' },
]
