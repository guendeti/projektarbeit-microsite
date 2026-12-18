# Sources used on the microsite

This list collects the external sources cited across the current chapters. Numbered references and precise locations remain in the individual chapters. The PetClinic links identify the fixed revisions used for the code comparisons.

## Software architecture and design

- Paul Clements, Felix Bachmann, Len Bass, David Garlan, James Ivers, Reed Little, Paulo Merson, Robert Nord and Judith Stafford, *Documenting Software Architectures: Views and Beyond*, 2nd ed., Addison-Wesley Professional, 2010. [Publisher-hosted chapter excerpt](https://ptgmedia.pearsoncmg.com/images/9780321552686/samplepages/0321552687.pdf).
- Martin Fowler, [*Software Architecture Guide*](https://martinfowler.com/architecture/), 2019.
- Martin Fowler, [*Presentation Domain Data Layering*](https://martinfowler.com/bliki/PresentationDomainDataLayering.html), 2015.
- Martin Fowler, [*Inversion of Control Containers and the Dependency Injection pattern*](https://martinfowler.com/articles/injection.html), 23 January 2004.
- Martin Fowler, [*Test Double*](https://martinfowler.com/bliki/TestDouble.html), definitions of fakes and mocks.
- Simon Brown, *The C4 model*, [“Abstractions”](https://c4model.com/abstractions), [“Diagrams”](https://c4model.com/diagrams) and [“System context diagram”](https://c4model.com/diagrams/system-context).
- James Lewis and Martin Fowler, [*Microservices*](https://martinfowler.com/articles/microservices.html), 2014.
- Martin Fowler, [*Monolith First*](https://martinfowler.com/bliki/MonolithFirst.html), 2015.
- Jeffrey Palermo, [*The Onion Architecture: Part 1*](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/) and [*Part 2*](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/), 2008.
- Randy Stafford, [*Service Layer*](https://martinfowler.com/eaaCatalog/serviceLayer.html), in Martin Fowler's *Patterns of Enterprise Application Architecture*, 2003.
- Robert C. Martin, [*The Clean Architecture*](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), 2012. The chapter links to [Martin’s original figure](https://blog.cleancoder.com/uncle-bob/images/2012-08-13-the-clean-architecture/CleanArchitecture.jpg) for comparison with our PetClinic illustration.
- Alistair Cockburn, [*Hexagonal Architecture*](https://alistair.cockburn.us/hexagonal-architecture/), 2005.
- INNOQ and the SCS community, [*Self-contained Systems*](https://scs-architecture.org/) and [*SCS vs. Microservices*](https://scs-architecture.org/vs-ms.html).
- ISA contributors, [*Independent Systems Architecture*](https://isa-principles.org/). The adapted principles table with PetClinic examples is shared under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Chris Richardson, [*Pattern: API Gateway*](https://microservices.io/patterns/apigateway.html).
- Chris Richardson, [*Pattern: Transactional outbox*](https://microservices.io/patterns/data/transactional-outbox.html).

## Framework documentation

- Spring Modulith team, *Spring Modulith Reference Documentation*, version 2.1.1. [*Fundamentals*](https://github.com/spring-projects/spring-modulith/blob/2.1.1/src/docs/antora/modules/ROOT/pages/fundamentals.adoc).

## Spring PetClinic codebases

- Spring Projects contributors, [*Spring PetClinic*](https://github.com/spring-projects/spring-petclinic). [Original Spring PetClinic with Spring Boot 4.2.0](https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c), commit `3be767b4d6ebde5e331302c546d31a3e6884737c`. The chapters use the README, visit form, database schema and code in the `owner` package, especially `VisitController`, `Visit`, `Pet`, `Owner` and `OwnerRepository`.

- Project fork, [Spring PetClinic Visit examples](https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3), commit `8d28f467305d46061274c7817688c0651de54cb3`. This revision contains the Layered, Clean and Onion Architecture implementations and their tests. The Clean implementation also illustrates Ports and Adapters.

- Spring PetClinic Microservices contributors, *Spring PetClinic Microservices*, commit `e8b747ab522721076cacb5cf688eb8a54ba8c5c9`. The Microservices chapter cites [`ApiGatewayController.getOwnerDetails`](https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L66) for gateway aggregation and [`VisitResource.create`](https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-visits-service/src/main/java/org/springframework/samples/petclinic/visits/web/VisitResource.java#L56-L65) for visit booking.

- Project fork, [HTTP and persistence checks](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/BookingRequestTests.java), [shared variant tests](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java) and [dependency checks](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/CleanArchitectureTests.java).

## Code and asset credits

- Apache Software Foundation, [*Apache License 2.0*](https://www.apache.org/licenses/LICENSE-2.0).
- [Local copy of the Apache License 2.0](public/apache-2.0.txt) for the PetClinic excerpts.
- [Bricolage Grotesque](public/fonts/OFL-Bricolage-Grotesque.txt) and [Lato](public/fonts/OFL-Lato.txt), SIL Open Font License.
- ZHAW School of Engineering, [media page](https://www.zhaw.ch/en/engineering/about-us/media), source of the university logo.
- The clinic, animals and lunchbox were generated with Google’s Nano Banana 3 from original prompts. The favicon adapts the [Leo illustration](public/clinic/leo.svg).

## Historical sources and case studies

- Thomas C. Hales, [“The Honeycomb Conjecture”](https://arxiv.org/abs/math/9906042), 8 June 1999, preprint.
- IMO, ILO and UNECE, [*Code of Practice for Packing of Cargo Transport Units*](https://www.imo.org/en/ourwork/safety/pages/ctu-code.aspx), intermodal transport.
- International Organization for Standardization, [“ISO 668:2020: Series 1 freight containers”](https://www.iso.org/standard/76912.html), classification, dimensions and ratings.
- Netflix, [“Termination behavior”](https://netflix.github.io/chaosmonkey/Termination-behavior/), *Chaos Monkey documentation*.
- Philip Müller, [“Under Deconstruction: The State of Shopify’s Monolith”](https://shopify.engineering/shopify-monolith), Shopify Engineering, 16 September 2020.
- London Museum, [“How Harry Beck revolutionised the Tube map”](https://www.londonmuseum.org.uk/collections/london-stories/harry-beck-revolutionised-tube-map/).

## Optional viewing

- CGP Grey, [*Hexagons are the Bestagons*](https://www.youtube.com/watch?v=thOifuHs6eY), linked from the Hexagonal Architecture chapter.
