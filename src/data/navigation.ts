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
    description: 'The Spring PetClinic application helps a veterinary clinic keep track of owners, pets and visits. The recording below shows a receptionist booking a visit for Leo, the cat we introduced on the home page.',
    chapters: [
      {
        slug: 'what-is-software-architecture',
        title: 'What is software architecture?',
        summary: 'What happens when a booking rule has to apply in more than one place? Using a simple change to the clinic’s opening days, we’ll explore responsibilities, boundaries and dependencies, three fundamental concepts in software architecture.',
      },
      {
        slug: 'system-vs-application-architecture',
        title: 'System vs. application architecture',
        summary: 'Moving a booking rule into a different class and moving it into a separate application have very different consequences. Explore both decisions and learn how the C4 model helps us understand software at different levels of detail.',
      },
    ],
  },
  {
    title: 'System architecture',
    slug: 'system-architecture',
    description: 'When developing a software system, one of the first architectural questions is how to divide it into individual applications and services. Should all features be part of a single application, or would it make sense to separate some of them?',
    chapters: [
      {
        slug: 'monolith',
        title: 'Monolith',
        summary: 'All features are deployed together as a single application. This simplifies communication between them, although an unfinished change to the vet directory may delay the release of a new booking feature.',
        diagram: 'monolith',
      },
      {
        slug: 'modular-monolith',
        title: 'Modular Monolith',
        summary: 'The application is divided into modules with clearly defined responsibilities and interfaces. Developers can change individual modules while continuing to deploy the application as a single unit.',
        diagram: 'modular',
      },
      {
        slug: 'microservices',
        title: 'Microservices',
        summary: 'Individual services can be deployed and scaled independently. In our example, however, booking a visit requires a response from another service, making the booking process dependent on its availability.',
        diagram: 'microservices',
      },
      {
        slug: 'scs-and-isa',
        title: 'Self-contained Systems',
        summary: 'Each system provides its own user interface, business logic and data. In our example, the booking system can continue operating with locally stored information, although recent ownership changes may not yet be available.',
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
    description: 'Once we’ve decided how to divide a software system into applications and services, another architectural question remains. How should we organise the code inside an individual application?',
    chapters: [
      {
        slug: 'layered-architecture',
        title: 'Layered Architecture',
        summary: 'The application is divided into layers with different responsibilities. Explore how moving a booking rule into a service layer could allow a web form and a file importer to share the same booking logic.',
        diagram: 'layered',
      },
      {
        slug: 'clean-architecture',
        title: 'Clean Architecture',
        summary: 'The business rules remain independent of technical details such as databases and web frameworks. Discover how the direction of dependencies makes this possible.',
        diagram: 'clean',
      },
      {
        slug: 'hexagonal-architecture',
        title: 'Hexagonal Architecture / Ports and Adapters',
        summary: 'Ports and adapters define how the application interacts with the outside world. Explore how a web controller and an automated test can initiate the same booking operation.',
        diagram: 'hexagonal',
      },
      {
        slug: 'onion-architecture',
        title: 'Onion Architecture',
        summary: 'The domain model sits at the centre of the application. Discover how a domain object can decide whether to accept a booking without knowing how the information is stored.',
        diagram: 'onion',
      },
      {
        slug: 'architecture-comparison',
        title: 'Architecture comparison',
        summary: 'Follow the same booking through the original application and all three refactored implementations. Compare where the rules are applied, how data is stored and what each approach allows you to test independently.',
      },
    ],
  },
];

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
