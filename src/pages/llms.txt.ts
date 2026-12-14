import type { APIRoute } from 'astro';
import { base, chapterGroups, siteName } from '../data/navigation';

export const GET: APIRoute = ({ site }) => {
  const index = [
    `# ${siteName}`,
    '',
    '> A ZHAW learning project that compares system and application architecture through the same Spring PetClinic booking example.',
    '',
    'The application variants are implemented and tested in the PetClinic fork. The Microservices and Self-contained Systems examples illustrate proposed designs through browser simulations.',
  ];

  for (const group of chapterGroups) {
    index.push('', `## ${group.title}`, '');
    for (const chapter of group.chapters) {
      const url = new URL(`${base}/chapters/${chapter.slug}/`, site);
      index.push(`- [${chapter.title}](${url}): ${chapter.summary}`);
    }
  }

  return new Response(index.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
