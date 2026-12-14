import type { APIRoute, GetStaticPaths } from 'astro';
import theme from '../../styles/theme.css?raw';

const diagrams = import.meta.glob<string>('../../assets/diagrams/*.svg', {
  eager: true,
  import: 'default',
  query: '?raw',
});

const tokens = theme.match(/:root\s*\{[^}]*\}/)?.[0];
if (!tokens) throw new Error('The shared design tokens are missing from theme.css.');

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(diagrams).map(([path, svg]) => ({
    params: { diagram: path.split('/').at(-1)!.replace(/\.svg$/, '') },
    props: { svg },
  }));

export const GET: APIRoute = ({ props }) => {
  const svg: string = props.svg;
  // SVGs used as images need their styles inside the file.
  const styledSvg = svg.replace(/<svg\b[^>]*>/, (tag) => `${tag}<style>${tokens}</style>`);
  return new Response(styledSvg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
