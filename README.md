# projektarbeit-microsite

Follow one Spring PetClinic booking from deployment choices to the Java code that checks the date. The Microservices and SCS examples are simulations. Layered, Clean/Hexagonal and Onion are runnable variants in the [PetClinic fork](https://github.com/guendeti/spring-petclinic#visit-booking-demo).

## Run locally

Use Node.js 22.22 or newer. Run `npm ci` and `npm run dev`, then open the printed URL under `/projektarbeit-microsite/`. For a production check run `npm run build` followed by `npm run preview`.

The site works without a Java server. To try the forms, start the fork separately and follow **Architecture comparison → Trying the variants yourself**. Code links point to the published examples. The additional local persistence and architecture tests require the matching local PetClinic working tree.

## Shared design

Use [theme.css](src/styles/theme.css) for colours, font roles, spacing, border widths and radii. Use [design.css](src/styles/design.css) for the appearance of reusable surfaces, links and controls. Page and component styles arrange those elements with grid, flex and responsive rules.

The shared page layout sets the outer content edges using `--content-width`. Text and full-width blocks use this column. Illustrations may be smaller inside it. Wide tables, diagrams and code scroll inside their own frames.

After `npm ci`, run `npx playwright install chromium` once. Run `npm run build` and then `npm run test:layout` to check the production build before publishing. The test compares published pages with the menu and checks content edges, horizontal overflow and speech-bubble shadows at 320, 390, 1024 and 1440 pixels. GitHub Pages deploys only after these checks pass.

| Purpose | Use |
| --- | --- |
| Group content, present a demo step, frame a note or diagram | `.surface` with the standard black border and radius. Choose white by default, or add `.surface-paper`, `.surface-neutral` or `.surface-accent`. Speech bubbles add a pointer and a hard black shadow in `chapter.css`. The shadow fits inside the content column. |
| Draw attention to a summary or aside | `.callout`. The Markdown TL;DR heading and its paragraph use the same paper and blue edge. |
| Continue to another chapter or demo step | `.navigation-action` inside `.navigation-end`. |
| Link to a chapter from a compact list, make a larger content card clickable, or offer a quiet overview link | `.card-link`, `.surface.linked-surface`, or `.quiet-link`, respectively. Inline links in prose stay underlined. |
| Choose a diagram state, open a disclosure, or use a small tool inside an illustration | `.choice-control`, `.disclosure-control`, or `.plain-control`. Use a native `button` for an action and an `a` for a destination. The inverse sidebar toggle uses `.menu-control`. |

Use Bricolage Grotesque for page and section headings, Atkinson Hyperlegible for reading text and controls, and the shared monospace stack for code. Code examples use the shared code-block styles in [chapter.css](src/styles/chapter.css) and Astro's syntax highlighting colours. Standalone diagram labels use the local diagram font stack. Their SVG sources live in [src/assets/diagrams](src/assets/diagrams). Astro adds the shared tokens when serving them at `/diagrams/<name>.svg`. Photographs, illustrations and logos retain their artwork colours.

Reuse an existing role when adding to a chapter or page. If the design needs a new role or colour, define it in the shared stylesheet and document the decision before applying it across pages.
