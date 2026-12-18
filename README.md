# Software Architecture Explained

This interactive microsite helps computer science students and developers compare software architectures by following a single visit booking through Spring PetClinic.

[Open the microsite](https://guendeti.github.io/projektarbeit-microsite/) · [Browse the sources](Sources.md)

Browser simulations explore Microservices and Self-contained Systems. The [PetClinic fork](https://github.com/guendeti/spring-petclinic#visit-booking-demo) provides three runnable Java implementations covering Layered, Clean, Hexagonal and Onion Architecture.

This site was developed in autumn 2026 as part of the BSc in Computer Science at the ZHAW School of Engineering. The site uses Astro, Markdown and TypeScript and is hosted on GitHub Pages.

## Run locally

Use Node.js 22.23.4 or newer and npm. The site runs independently of the Java application.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro under `/projektarbeit-microsite/`. To try the booking forms, follow the fork’s setup instructions and open **Architecture comparison → Trying the variants yourself**.

## Check the site

```sh
npx playwright install chromium
npm run build
npm run test:layout
```

The Playwright suite checks navigation, links, assets, the sitemap, interactive examples and layouts at 320, 390, 768, 1024, 1440 and 1920 pixels. To inspect the built site, run `npm run preview`. The GitHub Pages workflow runs the layout tests before deployment.

### Verify the Java excerpts

The chapters compare the original Spring PetClinic application on Spring Boot 4.2.0 (`3be767b4d6ebde5e331302c546d31a3e6884737c`) with [our booking variants](https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3). Clean and Hexagonal use the same implementation.

Run `npm run verify:code` with the PetClinic fork checked out at `../spring-petclinic`. The check needs the two Git revisions above and the matching working files. It fetches the community gateway example from GitHub over HTTPS.

## Project structure

- [Chapters](src/pages/chapters) contain the learning material and references.
- [Navigation](src/data/navigation.ts) defines the topics, chapter order and summaries.
- [Shared styles](src/styles) define typography, colours, spacing and reusable components.
- [SVG diagrams](src/assets/diagrams) use shared theme variables when served at `/diagrams/<name>.svg`.
