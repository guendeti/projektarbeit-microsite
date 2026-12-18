---
layout: ../../layouts/ChapterLayout.astro
title: 'System vs. application architecture'
description: "See how system deployment and dependencies within application code answer different architectural questions."
---

During a code review for the booking feature of the pet clinic, a colleague tells you, “I’ve moved the date check into a service so we can use it for file imports too.”

What exactly has changed? Has your colleague created another application that the pet clinic now needs to deploy, or simply moved some code into a different class?

Well, the term *service* can refer to both. It can describe an independently deployable software unit, as in a microservices architecture, or it can refer to a part of an application, such as a service class that provides functionality to other parts of the code.

To understand why these two changes have different consequences, we need to look at software architecture from two perspectives. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## TL;DR

System architecture describes how a software system is divided into applications and services and how they communicate. Application architecture describes how the code inside an individual application is organised. Changing how an application’s code is structured does not necessarily change how the overall system is organised, and vice versa.

## The C4 model

In the previous chapter, we learned how abstraction helps us focus on the details that matter. But how can we apply this idea when visualising software architecture?

It depends on what we want to understand. If we simply want to show how a receptionist interacts with the Spring PetClinic application, we don’t need to know anything about its internal structure. A developer investigating a booking failure, on the other hand, might need to see how the web application communicates with its database. And if we want to find out where the booking date is checked, we need to take a closer look at the code.

This is where the **C4 model**, developed by Simon Brown, comes in. It provides a way to visualise the same software system at four different levels of detail: system context, containers, components and code. <sup><a href="#ref-3">[3]</a></sup>

Let’s take a look at what each of these levels can tell us about the Spring PetClinic application.

### System context

At the highest level, we look at the software system as a whole. Who uses it, and which other systems does it interact with? In our example, the receptionist uses the Spring PetClinic application to manage owners, pets and visits. At this level, we’re interested in how people interact with the system rather than how the system works internally.

<figure class="architecture-figure c4-zoom" id="c4-system-context">
  <div class="c4-flow c4-context surface">
    <div class="c4-node c4-person surface">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="12" cy="6" r="3"/>
        <path d="M5 21v-3a7 7 0 0 1 14 0v3Z"/>
      </svg>
      <span><strong>Receptionist</strong><small>Person</small></span>
    </div>
    <p class="c4-relation">Books Leo’s visit <span class="c4-arrow" aria-hidden="true"></span></p>
    <div class="c4-node surface surface-accent c4-focus">
      <strong>The Spring PetClinic system</strong><small>Software system</small>
    </div>
  </div>
  <figcaption>The receptionist uses the Spring PetClinic application to book Leo’s visit. <sup><a href="#ref-3">[3]</a></sup></figcaption>
</figure>

### Containers

Let’s now take a closer look at what’s inside the blue box. At this level, we can see the applications and data stores that make up the system. In the C4 model, these are called **containers**.

<a href="#c4-containers" data-caption-ref>The container diagram</a> shows a configuration in which the Spring PetClinic application uses a separate PostgreSQL database. Note that the local demo uses an embedded H2 database instead. In either case, the booking functionality remains part of the web application. <sup><a href="#ref-3">[3]</a></sup>

<figure class="architecture-figure c4-zoom" id="c4-containers">
  <div class="c4-scope surface surface-neutral">
    <strong>Inside the Spring PetClinic system</strong>
    <div class="c4-flow">
      <div class="c4-node surface surface-accent c4-focus">
        <strong>Clinic web application</strong><small>Spring Boot container</small>
      </div>
      <p class="c4-relation">Reads records and saves visits <span class="c4-arrow" aria-hidden="true"></span></p>
      <div class="c4-node surface">
        <strong>Clinic database</strong><small>PostgreSQL data store</small>
      </div>
    </div>
  </div>
  <figcaption>The dashed outline represents the boundary of the Spring PetClinic system, which contains the web application and the database.</figcaption>
</figure>

### Components

Zooming in further, we can look inside the web application. Here, we can identify groups of related functionality, which we call **components**. One component might handle visit bookings, another might manage owner and pet records, and a third might provide the vet directory.

<figure class="architecture-figure c4-zoom" id="c4-components">
  <div class="c4-scope surface surface-neutral">
    <strong>Inside the clinic web application</strong>
    <div class="c4-components">
      <div class="c4-node surface">
        <strong>Owner management</strong><small>Manages owner and pet records</small>
      </div>
      <div class="c4-node surface surface-accent c4-focus">
        <strong>Visit booking</strong><small>Handles booking requests</small>
      </div>
      <div class="c4-node surface">
        <strong>Vet directory</strong><small>Lists vets and their specialties</small>
      </div>
    </div>
  </div>
  <figcaption>Three components within the clinic web application, with visit booking highlighted in blue.</figcaption>
</figure>

### Code

At the final level of the C4 model, we can see how these components are implemented in code. For example, we could examine the `VisitController` class to find out how the Spring PetClinic application processes a booking request.

<figure class="architecture-figure c4-zoom" id="c4-code">
  <div class="c4-scope surface surface-neutral">
    <strong>Inside visit booking</strong>
    <div class="c4-flow">
      <div class="c4-node surface">
        <strong><code>VisitController</code></strong><small>Checks whether the visit date is later than today</small>
      </div>
      <p class="c4-relation">Saves through <span class="c4-arrow" aria-hidden="true"></span></p>
      <div class="c4-node surface">
        <strong><code>OwnerRepository</code></strong><small>Repository interface used by the controller</small>
      </div>
    </div>
  </div>
  <figcaption>In the booking code, the controller checks the visit date and uses the repository to save the owner record along with the new visit.</figcaption>
</figure>

So how do these four levels relate to system architecture and application architecture?

When discussing **system architecture**, we'll often find the system context and container diagrams particularly useful. They help us understand which applications and data stores make up a system and how they interact.

When discussing **application architecture**, we'll usually need to look further inside an application. Component and code diagrams can help us understand how responsibilities are distributed and how the different parts of the code depend on one another.

Which level we choose ultimately depends on the question we want to answer.

## System architecture

Let’s start by looking at the software that needs to be running so that a receptionist is able to book a visit.

In the original Spring PetClinic application, managing owners and booking visits are part of the same web application. This means that when the receptionist selects a pet, the application can retrieve the owner’s information and record the visit within that same application.

But what if we divided this into two separate applications, one for managing owners and their pets and another for booking visits? Whenever a receptionist books a visit, the booking application would need to check if the selected pet belongs to the specified owner. Since this information is managed by another application, the two applications would need a way to communicate.

This is a trade-off because if we separate the two applications, developers can release changes to one without having to deploy the other. The downside is that the booking process may now depend on a network connection. So if the application responsible for managing owners is unavailable or takes too long to respond, the booking application may be unable to verify the pet’s ownership and therefore cannot confirm the visit.

These types of decisions and the different ways of organising a software system will be discussed in more detail in the section on [system architecture](../../topics/system-architecture/). <sup><a href="#ref-1">[1]</a></sup>

## Application architecture

So far, we’ve looked at how the pet clinic’s software can be divided into separate applications. Now let’s zoom in and see how the booking functionality is organised within the code.

In the original Spring PetClinic application, the `VisitController` receives the booking request and checks whether the selected date is in the future.

Let’s consider another possibility. The pet clinic might eventually want to introduce a feature that allows receptionists to import appointments from a file. Naturally, these appointments need to follow the same date rule as appointments entered through the web form.

Rather than implementing the same check twice, the developers could move the check into a separate class called `VisitService`. This way, both the web controller and the file importer could use the same booking logic.

Note that this doesn’t mean that we now have another application. Although we’ve introduced a service class, the booking functionality is still part of the same application. All we have changed is how responsibilities and dependencies are organised within the code.

We will discuss such decisions and the different ways of organising application code later on in the section on [application architecture](../../topics/application-architecture/). <sup><a href="#ref-2">[2]</a></sup>

## How the two perspectives relate

Does choosing a particular system architecture also determine how we need to organise the code within each application? Not necessarily. The two perspectives address different architectural concerns and can therefore be combined in various ways.

For example, a team could organise a monolithic application using [Clean Architecture](../clean-architecture/). Another team could use [Layered Architecture](../layered-architecture/) inside each of its [microservices](../microservices/). Both teams have made decisions about how their systems are deployed as well as how their application code is structured. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

Changes at one architectural level do not necessarily require changes at the other. As we’ve seen, moving the date check from a controller into a service class does not require a separate application. Similarly, moving the booking functionality into a separate application does not necessarily change how the booking rules are implemented.

Now, how do we know whether a particular decision concerns system architecture or application architecture? The questions in <a href="#architecture-perspectives" data-caption-ref>the table</a> can help us distinguish between the two.

<div class="table-scroll">

<table id="architecture-perspectives">
  <caption><span>Typical questions for determining whether a decision concerns system or application architecture.</span></caption>
  <thead>
    <tr>
      <th scope="col">Question</th>
      <th scope="col">Architectural view</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Which functions belong in the same application or in separate services?</th>
      <td>System architecture</td>
    </tr>
    <tr>
      <th scope="row">How do applications communicate with one another?</th>
      <td>System architecture</td>
    </tr>
    <tr>
      <th scope="row">Which parts of the system can be deployed independently?</th>
      <td>System architecture</td>
    </tr>
    <tr>
      <th scope="row">How are responsibilities divided within an application?</th>
      <td>Application architecture</td>
    </tr>
    <tr>
      <th scope="row">How do different parts of the code depend on one another?</th>
      <td>Application architecture</td>
    </tr>
  </tbody>
</table>

</div>

Let’s return to our colleague’s original statement: “I’ve moved the date check into a service so we can use it for file imports too.”

We now know that the term *service* can refer to different things. Moving the date check into a separate class changes the application architecture, while moving the entire booking functionality into a separately deployed service also affects the system architecture.

Understanding this distinction helps us identify the architectural decisions we need to make and the consequences they may have.

With that in mind, we can now explore the different ways a software system can be organised.

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," 25 March 2014, introduction and sections "Componentization via Services" and "Design for failure." Accessed 3 November 2026.

<a id="ref-2"></a>
**[2]** Martin Fowler, "[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)," 26 August 2015, discussion of responsibilities, dependency direction and logical layers versus physical tiers. Accessed 3 November 2026.

<a id="ref-3"></a>
**[3]** Simon Brown, *The C4 model*, [Diagrams](https://c4model.com/diagrams) and [System context diagram](https://c4model.com/diagrams/system-context). Accessed 18 December 2026.

<a id="ref-4"></a>
**[4]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," 13 August 2012, introduction and section "The Dependency Rule." Accessed 3 November 2026.
