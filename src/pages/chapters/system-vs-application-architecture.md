---
layout: ../../layouts/ChapterLayout.astro
title: 'System vs. application architecture'
description: "See how system deployment and dependencies within application code answer different architectural questions."
---

Imagine you’re working on the booking feature of a veterinary clinic application. During a code review, a colleague tells you, “I’ve moved the date check into a service so we can use it for file imports too.”

What exactly has changed? Has your colleague created another application that the clinic now needs to deploy, or simply moved some code into a different class?

Both interpretations are possible. To understand the difference, we need to look at the software from two perspectives. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## TL;DR

System architecture describes how a software system is divided into applications and services and how they communicate. Application architecture describes how the code inside an individual application is organised. A change to one can leave the other entirely untouched.

## The C4 model

Think about how you use an online map. When planning a journey between two cities, you probably start by looking at the roads connecting them. Once you reach your destination, you zoom in to find a particular street or building.

We can explore software in a similar way. Depending on what we want to understand, we may need an overview of the entire system or a closer look at a particular part of its implementation.

Simon Brown’s **C4 model** provides a way to describe software architecture at four different levels of detail. Each level brings a different aspect of the software into focus. <sup><a href="#ref-3">[3]</a></sup>

### System context

At the highest level, we look at the software system as a whole. Who uses it, and which other systems does it interact with? For the Spring PetClinic application, we might start by showing the clinic staff and the application they use to manage owners, pets and visits.

### Containers

Zooming in, we can see the applications and data stores that make up the system. For example, the Spring PetClinic system can consist of a web application and a separate database. In the C4 model, the term container refers to an application or data store and does not necessarily mean a Docker container.

### Components

Looking inside the web application, we can identify groups of related functionality. One component might handle visit bookings, while another manages owner information.

### Code

Finally, we can examine the classes, interfaces and methods that implement a component. For example, we could look at the `VisitController` class to find out how the Spring PetClinic application processes a booking request.

Throughout this site, we’ll use two broader perspectives to explore these levels. **System architecture** focuses on the system as a whole, its applications and their connections. **Application architecture** takes us inside an individual application to examine its components and code.

## System architecture

Let’s start by looking at the software that needs to be running for a receptionist to book a visit.

In the Spring PetClinic application, managing owners and booking visits are both part of the same web application. When the receptionist selects a pet, the application can retrieve the owner’s information and record the visit within that same application.

Now imagine that we move owner management and visit booking into two separate services, called Owners and Visits. Before accepting a booking, Visits might need to ask Owners whether the selected pet belongs to the specified owner.

This gives the two teams more freedom to release changes independently. However, the booking process may now depend on a network connection. What happens if Owners is unavailable or takes too long to respond?

Decisions about how to divide a system into applications and services, how they communicate and how they are deployed are questions of system architecture. <sup><a href="#ref-1">[1]</a></sup>

## Application architecture

Now let’s zoom in on the application responsible for booking visits. Regardless of whether it runs on its own or as part of a larger system, the developers still need to decide how to organise its code.

In the original Spring PetClinic application, the `VisitController` receives the booking request and checks whether the selected date is in the future.

Suppose the clinic now wants to import appointments from a file. The imported appointments need to follow the same date rule as appointments entered through the web form.

Rather than implementing the check a second time, the developers could move it into a class called `VisitService`. Both the web controller and the file importer could then use the same booking logic.

Although we’ve introduced a service, the clinic still has only one application to deploy. What has changed is the way responsibilities and dependencies are organised within that application. This is a question of application architecture. <sup><a href="#ref-2">[2]</a></sup>

## How the two perspectives relate

Once we distinguish between these two perspectives, it becomes easier to see how they can be combined.

For example, a team could organise a monolithic application using Clean Architecture. Another team could use Layered Architecture inside each of its microservices. Both teams have made decisions about how their systems are deployed as well as how their application code is structured. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

The two decisions can also change independently. Moving a date check from a controller into a service class doesn’t require a new deployment unit. Similarly, moving an existing booking component into a separate application doesn’t necessarily change where its date rule is implemented.

When you’re unsure which perspective a particular decision belongs to, the following questions can help.

<div class="table-scroll">

| Question | Architectural view |
| --- | --- |
| Which functions belong in the same application or in separate services? | System architecture |
| How do applications communicate with one another? | System architecture |
| How are responsibilities divided within an application? | Application architecture |
| How do different parts of the code depend on one another? | Application architecture |

</div>

## Applying the C4 model to the Spring PetClinic application

Let’s bring these ideas together by looking at the Spring PetClinic application at different levels of detail.

Starting with the outermost box, you’ll find the Spring PetClinic system. Inside it are the web application and the database. If you look further inside the web application, you’ll find the component responsible for visit bookings and, finally, the Java class that handles the original booking request.

The diagram shows a configuration in which the Spring PetClinic application uses a [separate PostgreSQL database](../monolith/#what-one-release-boundary-means). The local demo uses an embedded H2 database instead. In both configurations, the booking component remains part of the web application. <sup><a href="#ref-3">[3]</a></sup>

The nested boxes show where each part of the software belongs. But what actually happens when a receptionist submits a booking? Follow the example below to see the calls between the different parts of the application.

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
<section class="architecture-detail surface surface-paper">
  <h3>Follow a booking at runtime</h3>
  <p>In our Clean and Hexagonal Architecture example, the web controller receives the booking request and passes it to the booking operation. The booking operation then uses a persistence adapter to access the stored data. Follow the arrows to see the order in which these calls take place.</p>
  <div class="architecture-flow surface surface-accent" role="group" aria-label="Application view: the web controller calls the booking operation, which calls the persistence adapter.">
    <span class="flow-node surface">Web controller</span>
    <span class="flow-connection" aria-hidden="true">Calls <span>→</span></span>
    <span class="flow-node surface">Booking operation</span>
    <span class="flow-connection" aria-hidden="true">Calls <span>→</span></span>
    <span class="flow-node surface">Persistence adapter</span>
  </div>
</section>
<figcaption>Our simplified view of the Spring PetClinic application uses Simon Brown’s C4 levels. <sup><a href="#ref-3">[3]</a></sup> Moving the date check into a booking class changes the calls inside the web application. The connection to the data store can stay exactly where it is. The <a href="../clean-architecture/#where-the-boundary-falls-in-spring-petclinic">Clean example</a> compares those calls with dependencies in the source code.</figcaption>
</figure>

Returning to our colleague’s original statement, moving the date check into a service class changes the application architecture. Moving the entire booking functionality into a separately deployed service also changes the system architecture.

With that distinction in mind, we can now explore the different ways a software system can be organised, starting with the monolith.

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, [“Microservices”](https://martinfowler.com/articles/microservices.html), 25 March 2014, introduction and sections "Componentization via Services" and "Design for failure." Original article. Accessed 3 November 2026.

<a id="ref-2"></a>
**[2]** Martin Fowler, [“Presentation Domain Data Layering”](https://martinfowler.com/bliki/PresentationDomainDataLayering.html), 26 August 2015, discussion of responsibilities, dependency direction and logical layers versus physical tiers. Original article. Accessed 3 November 2026.

<a id="ref-3"></a>
**[3]** Simon Brown, *The C4 model*, [“Abstractions”](https://c4model.com/abstractions), overview of software systems, containers, components and code. Accessed 3 November 2026.

<a id="ref-4"></a>
**[4]** Robert C. Martin, [“The Clean Architecture”](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), 13 August 2012, introduction and section "The Dependency Rule." Original article. Accessed 3 November 2026.
