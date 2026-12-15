---
layout: ../../layouts/ChapterLayout.astro
title: 'Independent Systems Architecture (ISA)'
description: "See which decisions the teams behind the clinic’s independent systems need to share and which they can make locally."
---

Giving development teams the freedom to build and deploy their software independently sounds appealing. But how independent can two systems really be if they still need to exchange information?

Consider the veterinary clinic. The team responsible for managing owner records wants to change how it stores the relationship between a pet and its owner. Should the team responsible for booking visits also have to modify its application?

**Independent Systems Architecture (ISA)** provides a set of principles for designing and operating software systems in which individual parts can evolve independently. A central idea is to distinguish between decisions that teams need to make together and decisions that can be made within an individual system. <sup><a href="#ref-1">[1]</a></sup>

These principles are particularly relevant to [microservices](../microservices/) and [self-contained systems](../scs-and-isa/).

## TL;DR

Independent Systems Architecture encourages teams to agree on how their systems interact while retaining the freedom to make internal design decisions. Shared agreements may include communication protocols, message formats and failure handling, while individual teams can choose how to organise their code and store their data.

## Macro and micro architecture

To understand the distinction between shared and local decisions, let’s return to the [ownership updates in our self-contained systems example](../scs-and-isa/#booking-a-visit-in-the-pet-clinic).

Suppose the Visits system receives two updates about the same pet. The first update contains version 8 of the pet record. Shortly afterwards, another message arrives containing version 7.

How does the Visits system know which update to keep?

Both teams need to agree that the version number increases whenever the corresponding pet record changes and that each update contains all the information Visits needs for that pet. Based on this agreement, the Visits system can recognise that version 7 is outdated and safely ignore it.

This shared decision is part of the **macro architecture**. It defines a rule that both systems need to understand in order to communicate correctly. <sup><a href="#ref-1">[1]</a></sup>

How the Visits system stores the latest version number, however, is an internal decision. The development team could store it in a relational database or use another suitable storage mechanism without affecting the Owners system.

Decisions of this kind belong to the **micro architecture**. <sup><a href="#ref-1">[1]</a></sup>

<a id="principles-for-independent-systems"></a>

## The nine principles of Independent Systems Architecture

Independent Systems Architecture defines nine principles that address different aspects of developing, deploying and operating independent systems.

In the following table, each principle is accompanied by an example from the veterinary clinic. The terms **must** and **should** reflect the distinction made by the original authors between mandatory requirements and recommendations that allow for exceptions. <sup><a href="#ref-1">[1]</a></sup>

<div class="table-scroll">

| ISA principle | Strength | Example in the pet clinic |
| --- | --- | --- |
| 1. Access modules through their interfaces. | Must | The Visits system receives published updates about pets without accessing the internal database tables of the Owners system. |
| 2. Separate shared and local design decisions. | Must | Both teams agree on the fields included in an ownership update, while each team decides how to store that information internally. |
| 3. Run modules separately. | Must | Owners, Visits and Vets run in separate processes and can be deployed independently. |
| 4. Agree on a limited set of ways to communicate. | Must | The teams agree to use hyperlinks for navigation and a common messaging protocol for exchanging updates. |
| 5. Agree on metadata. | Must | Each system understands the information used to identify the receptionist who is currently signed in. |
| 6. Give each module its own continuous delivery pipeline. | Must | The Visits team can build, test and deploy a new version of the booking form independently. |
| 7. Use common operating practices. | Should | Common approaches to logging and monitoring help the teams investigate failed ownership updates. |
| 8. Apply shared standards at the interface. | Should | Both teams agree on the format of an ownership update, while remaining free to choose their own JSON libraries. |
| 9. Design for failures and recovery. | Must | The Visits system can continue working with local records during an outage and recover from a crash without losing previously saved bookings. |

</div>

<p class="diagram-credit">Table adapted from <a href="https://isa-principles.org/">Independent Systems Architecture</a> by the ISA contributors. We shortened the principles and added PetClinic examples. This table is licensed under <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>

To see how these principles influence everyday development decisions, let’s take a closer look at two examples from the table.

### Independent deployment pipelines

Principle 6 states that each module must have its own continuous delivery pipeline. In practice, this allows a team to build, test and release its software without having to wait for the release cycle of another team. <sup><a href="#ref-1">[1]</a></sup>

For example, before deploying a new version of the Visits system, the team could automatically test what happens when ownership updates arrive in the wrong order. The test could first deliver version 8 and then version 7, verifying that the system continues to use the information from version 8.

If the test fails, the Visits team can stop its own release without preventing the Owners team from deploying an unrelated change.

### Standardising interfaces

Principle 8 encourages teams to apply shared standards at the interfaces between their systems. To understand why this matters, consider how goods are transported across different parts of the world. <sup><a href="#ref-1">[1]</a></sup>

<aside class="chapter-fun-fact" aria-labelledby="standardise-the-boundary">
  <img src="../../clinic/bird.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="standardise-the-boundary">One container, three kinds of transport</strong><br />
    A shipping container can travel across the ocean on a ship, continue its journey by train and finally be delivered by truck. Although these vehicles operate in very different ways, they can all transport the same container because its dimensions and connection points follow common standards. <sup><a href="#ref-2">[2]</a></sup></p>
    <figure class="architecture-figure">
      <img class="analogy-diagram" src="../../diagrams/intermodal-containers.svg" width="600" height="188" alt="A ship, a train and a truck each carry the same type of orange freight container." loading="lazy" decoding="async" />
      <figcaption>Our transport analogy for principle 8. The vehicle changes, but the container still fits. <sup><a href="#ref-2">[2]</a></sup></figcaption>
    </figure>
    <p>The same idea applies to software interfaces. Two systems can use different programming languages, databases and internal data structures as long as they agree on how information is exchanged. <sup><a href="#ref-1">[1]</a></sup></p>
  </div>
</aside>

In our pet transfer example, both systems agree that `petId` identifies the pet, `ownerId` identifies its current owner and `version` represents the sequence of updates for that particular pet.

The Visits team is free to store these values differently from the Owners team. However, if the two systems interpret the meaning of `version` differently, the Visits system might accidentally discard a valid ownership update.

Agreeing on an interface therefore involves more than choosing a common message format. Both systems also need to agree on what the information means.

## From system architecture to application architecture

Throughout this section, we’ve explored several ways of organising a software system. We’ve seen how the decision to deploy features together or separately affects the way teams work, how applications communicate and what happens when part of the system becomes unavailable.

However, regardless of whether the clinic operates a single monolithic application, several microservices or a collection of self-contained systems, the developers still need to organise the code within each application.

Where should the booking rules belong? How should the application access the database? And how can developers test a business rule without starting the entire application?

In the [next section](../../topics/application-architecture/), we’ll explore these questions through **Layered, Clean, Hexagonal and Onion Architecture**, using the same booking process in the Spring PetClinic application.

## References

<a id="ref-1"></a>
**[1]** ISA contributors, "[Independent Systems Architecture](https://isa-principles.org/)," sections "Terms" and "Principles." Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** International Organization for Standardization, "[ISO 668:2020: Series 1 freight containers](https://www.iso.org/standard/76912.html)," classification, dimensions and ratings. IMO, ILO and UNECE, [*Code of Practice for Packing of Cargo Transport Units*](https://www.imo.org/en/ourwork/safety/pages/ctu-code.aspx), overview of the intermodal transport chain. Accessed 15 December 2026.
