---
layout: ../../layouts/ChapterLayout.astro
title: 'System vs. application architecture'
description: "See how system deployment and dependencies within application code answer different architectural questions."
---

Moving the visit-date check from the web controller into a booking service lets a file import use the same rule. PetClinic can still ship as one application. Moving booking into a separately deployed service also changes how it runs. If it needs current owner records, it now has to handle the case where it cannot reach Owners. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

## TL;DR

System architecture concerns application boundaries, communication and deployment. Application architecture concerns internal responsibilities and dependencies. A system built from microservices can use Clean, Hexagonal or Onion Architecture inside its services.

## System architecture

At the system level, we look at which applications and data stores make up a system and how they interact. The C4 model helps us understand this structure by describing software at different levels of detail, from the overall system down to its code.

In the C4 model, a software system consists of one or more containers, such as applications and data stores. Within an application, components group related functionality, while code elements, such as classes and interfaces, implement those components. This allows us to understand both how the system is organised as a whole and how its individual applications are structured. <sup><a href="#ref-1">[1]</a></sup>

Consider the pet clinic from the previous chapter. Visit booking and owner management could remain in one application or be separated into independently deployable services. This decision affects how changes are released and how the services communicate. While separate services offer more independence, communication between them can fail or time out, and changes to their interfaces may still require coordination between teams. <sup><a href="#ref-2">[2]</a></sup>

## Application architecture

At the application level, we focus on how the code within an application is organised. Which part handles incoming requests? Where are business rules implemented? How is data stored and retrieved? Application architecture concerns how these responsibilities are divided and how the different parts of the code depend on one another.

For example, the code that receives a request may rely on another part to apply business rules and access stored data. How we separate these responsibilities affects how easily we can modify or test them. These decisions concern the internal structure of the application and do not require separate deployments. <sup><a href="#ref-3">[3]</a></sup>

There are different ways to organise this structure, including Layered, Clean, Hexagonal and Onion Architecture. Each approach provides its own way of arranging responsibilities and dependencies, which we will examine in the following chapters. <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

## How the two perspectives relate

System and application architecture describe different aspects of the same software. System architecture concerns how functionality is divided between applications, while application architecture focuses on how the code inside each application is organised. These decisions are related, but one does not determine the other.

For example, a monolith can use Clean Architecture to organise its code, while an individual microservice can use Layered Architecture. Having separate services does not automatically mean that their internal code is well organised. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

The following questions help distinguish the two perspectives.

<div class="table-scroll">

| Question | Architectural view |
| --- | --- |
| Which functions belong in the same application or in separate services? | System architecture |
| How do applications communicate with one another? | System architecture |
| How are responsibilities divided within an application? | Application architecture |
| How do different parts of the code depend on one another? | Application architecture |

</div>

## Applying both perspectives to the pet clinic

The C4 levels describe structure at different scales. This view shows PetClinic with a separate database, as in the [PostgreSQL setup](../monolith/#what-one-release-boundary-means). The local demo uses embedded H2 in the web application process. The booking component sits inside the web application in both setups. <sup><a href="#ref-1">[1]</a></sup>

<figure class="architecture-figure">
<div class="c4-boundary surface" role="group" aria-label="Spring PetClinic structure">
  <strong>Spring PetClinic</strong>
  <small>Software system</small>
  <div class="c4-containers">
    <div class="c4-boundary c4-application surface surface-accent">
      <strong>Clinic web application</strong>
      <small>Container</small>
      <div class="c4-boundary surface">
        <strong>Visit booking</strong>
        <small>Component</small>
        <a href="../monolith/#how-the-application-records-a-visit">Find <code>VisitController</code> in the original booking</a>
        <small>Code</small>
      </div>
    </div>
    <div class="c4-boundary surface">
      <strong>Data store</strong>
      <small>Container</small>
      <p>The web application reads owner and pet records from this store and writes new visits to it.</p>
    </div>
  </div>
</div>
<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">Follow a booking at runtime</summary>
  <p>In the refactored clinic web application, the controller hands the request to the booking operation, which calls the persistence adapter. The arrows trace those calls.</p>
  <div class="architecture-flow surface surface-accent" role="group" aria-label="Application view: the web controller calls the booking operation, which calls the persistence adapter.">
    <span class="flow-node surface">Web controller</span>
    <span class="flow-connection" aria-hidden="true">Calls <span>→</span></span>
    <span class="flow-node surface">Booking operation</span>
    <span class="flow-connection" aria-hidden="true">Calls <span>→</span></span>
    <span class="flow-node surface">Persistence adapter</span>
  </div>
</details>
<figcaption>The boxes show what belongs inside each boundary. The runtime view follows calls within the clinic web application. The <a href="../clean-architecture/#where-the-boundary-falls-in-spring-petclinic">Clean example</a> compares those calls with dependencies in the source code.</figcaption>
</figure>

## References

<a id="ref-1"></a>
**[1]** Simon Brown, *The C4 model*, ["Abstractions"](https://c4model.com/abstractions), overview of software systems, containers, components and code. Accessed 3 November 2026.

<a id="ref-2"></a>
**[2]** James Lewis and Martin Fowler, ["Microservices"](https://martinfowler.com/articles/microservices.html), 25 March 2014, introduction and sections "Componentization via Services" and "Design for failure." Original article. Accessed 3 November 2026.

<a id="ref-3"></a>
**[3]** Martin Fowler, ["Presentation Domain Data Layering"](https://martinfowler.com/bliki/PresentationDomainDataLayering.html), 26 August 2015, discussion of responsibilities, dependency direction and logical layers versus physical tiers. Original article. Accessed 3 November 2026.

<a id="ref-4"></a>
**[4]** Robert C. Martin, ["The Clean Architecture"](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), 13 August 2012, introduction and section "The Dependency Rule." Original article. Accessed 3 November 2026.
