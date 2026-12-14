export const siteNameLead = 'Software Architecture';
export const siteNameAccent = 'Explained';
export const siteName = `${siteNameLead} ${siteNameAccent}`;
export const siteSubtitle = 'Understanding architectural patterns through Spring PetClinic';

export type TopicDiagram = 'monolith' | 'modular' | 'microservices' | 'scs' | 'layered' | 'clean' | 'hexagonal' | 'onion';

interface ChapterGroup {
  title: string;
  slug: string;
  description: string;
  chapters: { slug: string; title: string; summary: string; diagram?: TopicDiagram }[];
}

export const chapterGroups: ChapterGroup[] = [
  {
    title: 'Foundations',
    slug: 'foundations',
    description: 'Software architecture describes how software is organised and how its parts work together. These chapters explain how to divide responsibilities, where to draw boundaries and what each part relies on. They also show how the questions change when you look inside one application.',
    chapters: [
      {
        slug: 'what-is-software-architecture',
        title: 'What is software architecture?',
        summary: 'Software architecture describes how software is organised and what its parts depend on. These decisions affect how easy the software is to change, test and extend.',
      },
      {
        slug: 'system-vs-application-architecture',
        title: 'System vs. application architecture',
        summary: 'System architecture looks at how applications and data stores work together. Application architecture looks at how responsibilities and dependencies are organised inside one application. The same system can be described from both perspectives.',
      },
    ],
  },
  {
    title: 'System architecture',
    slug: 'system-architecture',
    description: 'System architecture looks at how applications, services and data stores work together. Different designs organise what gets released together, which parts own the data and how the system behaves when one part is unavailable.',
    chapters: [
      {
        slug: 'monolith',
        title: 'Monolith',
        summary: 'A monolith is built and released as one application. When a feature changes, the team deploys a new version of the whole application.',
        diagram: 'monolith',
      },
      {
        slug: 'modular-monolith',
        title: 'Modular Monolith',
        summary: 'The clinic still deploys one application. Here, one module handles owners and visits while another handles vets. Each exposes an interface and keeps its internal details private.',
        diagram: 'modular',
      },
      {
        slug: 'microservices',
        title: 'Microservices',
        summary: 'The clinic can deploy each service independently. In this design, Visits asks Owners to verify pet ownership over HTTP and waits for a reply before confirming the booking.',
        diagram: 'microservices',
      },
      {
        slug: 'scs-and-isa',
        title: 'Self-contained Systems',
        summary: 'Each web application owns its user interface, logic and data. Here, Visits checks a local copy of ownership records. Booking can continue during an Owners outage, but recent transfers may be missing.',
        diagram: 'scs',
      },
      {
        slug: 'independent-systems-architecture',
        title: 'Independent Systems Architecture (ISA)',
        summary: 'See which decisions independent systems need to share and which each team can make locally.',
      },
    ],
  },
  {
    title: 'Application architecture',
    slug: 'application-architecture',
    description: 'Application architecture looks at how code is organised inside an application. Different approaches shape where requests are handled, where business rules live and how the code accesses data. These choices affect what can be changed or tested independently.',
    chapters: [
      {
        slug: 'layered-architecture',
        title: 'Layered Architecture',
        summary: 'Layered Architecture groups code by responsibility, such as handling requests, applying business rules or accessing data. This lets different entry points, such as a web form and a file import, reuse the same rules.',
        diagram: 'layered',
      },
      {
        slug: 'clean-architecture',
        title: 'Clean Architecture',
        summary: 'In Clean Architecture, dependencies in the code point towards the application and business rules. The inner code can define what it needs from storage, and an outer adapter can provide it.',
        diagram: 'clean',
      },
      {
        slug: 'hexagonal-architecture',
        title: 'Hexagonal Architecture / Ports and Adapters',
        summary: 'Ports define how the application interacts with the outside world. Adapters connect specific technologies to those ports. This lets the application use different adapters for the same purpose, such as storing data.',
        diagram: 'hexagonal',
      },
      {
        slug: 'onion-architecture',
        title: 'Onion Architecture',
        summary: 'The domain model sits at the centre and holds the business rules. Application services coordinate tasks around it. Technical details such as data storage sit at the outside and depend on the inner code.',
        diagram: 'onion',
      },
      {
        slug: 'architecture-comparison',
        title: 'Architecture comparison',
        summary: 'Compare where different approaches place business rules and how they connect to data storage. See how those choices affect which parts of the code can be tested independently.',
      },
    ],
  },
];

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
