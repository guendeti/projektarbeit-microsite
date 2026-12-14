import type { APIRoute } from 'astro';
import { base, chapterGroups } from '../data/navigation';

export const GET: APIRoute = ({ site }) => {
  const chapters = chapterGroups.flatMap(group => group.chapters);
  const paths = ['/', '/about/', '/demo/', ...chapterGroups.map(group => `/topics/${group.slug}/`),
    ...chapters.map(chapter => `/chapters/${chapter.slug}/`)];
  const entries = paths.map(path => {
    const url = new URL(`${base}${path}`, site);
    return `  <url><loc>${url}</loc></url>`;
  });
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
  ].join('\n');
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
