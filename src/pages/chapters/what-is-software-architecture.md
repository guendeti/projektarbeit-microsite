---
layout: ../../layouts/ChapterLayout.astro
title: 'What is software architecture?'
description: "Use a visit booking rule to see how responsibilities, boundaries and dependencies shape software architecture."
---

Software architecture is about how a software system is organised. It describes how responsibilities are divided and how different parts work together. These choices affect more than the appearance of the code. They influence how well the system meets its requirements and how much work future changes require. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## TL;DR

Architecture shapes where responsibilities sit and how parts of the software depend on one another. Separating a rule can make it easier to reuse, but the extra boundary adds work. The goal is to organise the software around its real requirements while understanding what each choice costs.

## What makes a decision architectural?

Imagine we are building an application for a pet clinic. Receptionists use a form to book visits for pets. They select a pet, enter a date and provide a short description, and the application checks the information before saving the visit.

Consider a possible change to the clinic’s rules. The clinic wants to block bookings on days when it is closed. We could add that check directly to the code that handles the form, but what if the clinic later wants to let staff reschedule existing visits? Since the same rule would apply to both operations, we need to decide where it belongs.

We could repeat the check in both places or keep it in a part of the application that both operations use. Either choice affects how the code is organised and where a later change to the rule must be made. Whether we call this an architectural decision depends on how important the rule is and how much of the application the choice affects. There is no strict dividing line between architecture and other design decisions. <sup><a href="#ref-2">[2]</a></sup>

## Responsibilities, boundaries and dependencies

For the proposed opening-days rule, the application would receive the booking details, check whether the clinic is open and save the visit if allowed. Each of these tasks is a **responsibility**. The form code may handle all three, but keeping the booking rule in one place becomes more useful when rescheduling must follow it too. <sup><a href="#ref-3">[3]</a></sup>

A **boundary** separates the parts of an application that have different responsibilities. In our example, we could separate form handling and booking rules. Both parts would still work together through a call to the rule-checking code. The form handler would pass the selected date to that code instead of checking the date itself. The rescheduling operation could then use the same rules. <sup><a href="#ref-3">[3]</a></sup>

A **dependency** exists when one part of an application relies on another. In our example, the form handler depends on the booking rule because it uses that rule to check the selected date. However, the booking rule does not need to know anything about the form. It can receive the selected date without depending on form-handling code, allowing other operations, such as rescheduling visits, to use the same rule. <sup><a href="#ref-3">[3]</a></sup>

<aside class="chapter-fun-fact" aria-labelledby="when-less-detail">
  <img src="../../clinic/bird.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="when-less-detail">When less detail makes a better map</strong><br />
    Harry Beck's London Underground map, first published in 1933, prioritised connections over geographical accuracy. By leaving out unnecessary details, the map made it easier to navigate the network. <sup><a href="#ref-6">[6]</a></sup></p>
    <p>Software architecture diagrams follow a similar idea. What you leave out can be just as important as what you include.</p>
  </div>
</aside>

<figure class="architecture-figure">
  <img class="analogy-diagram" src="../../diagrams/transit-abstraction.svg" width="600" height="236" alt="Two maps of the same fictional network. One line connects A, B and C. The other connects D, B and E. In the schematic view the lines are straightened and the interchange at B stays the same." loading="lazy" decoding="async" />
  <figcaption>Both maps show the same stations and connections. The schematic view leaves out the shape of the routes and keeps the interchange at B.</figcaption>
</figure>

## Understanding architectural trade-offs

How should we decide where to place the booking rule? The answer depends on the application's requirements and the consequences of each approach.

Separating the booking rule from the form makes it easier to reuse, but also adds code to maintain. If the form is the only place that needs the rule, this extra structure may offer little benefit. Once rescheduling must follow the same rules, the separation becomes more useful. This is a **trade-off**, where gaining one benefit comes with certain costs.

Other requirements raise different questions. The clinic may need to protect sensitive information, handle storage failures or keep booking responsive when many staff members use it. Security, reliability and performance can matter just as much as making the code easy to change. <sup><a href="#ref-1">[1]</a></sup>

So far, we have looked at responsibilities and dependencies within one application. These are questions of application architecture. System architecture considers the wider arrangement of applications and how they communicate. The next chapter examines this distinction more closely. <sup><a href="#ref-4">[4]</a></sup>

- **Can the Visits team release a change on its own?** Start by considering [what the clinic deploys together](../monolith/#what-one-release-boundary-means). If teams deploy independently, the [ISA principles](../independent-systems-architecture/) show where they still need shared agreements.
- **Where would we change and test the booking rule?** Follow the same rule through [two application architectures](../architecture-comparison/#where-would-you-change-the-booking-rule).

## About the Spring PetClinic example

Spring PetClinic is an open-source sample application for a pet clinic. The receptionist opens an owner’s page, chooses a pet and records a visit with a date and a short description. When a date is present, the original application checks that it is later than today. <sup><a href="#ref-5">[5]</a></sup>

[See the original booking in Foundations](../../topics/foundations/#booking-recording), from the form to the saved visit on the owner’s page.

Throughout the site, **Original Spring PetClinic** identifies code from the [official project](https://github.com/spring-projects/spring-petclinic). **Our refactoring** and **Our tests** identify code we added. The code links open the matching revision in <a href="https://github.com/guendeti/spring-petclinic" target="_blank" rel="noopener noreferrer">our PetClinic fork</a>. A **proposed design** shows how the pet clinic could work with different boundaries, for example if booking ran as a separate application. You can follow the [booking across the original and refactored versions](../architecture-comparison/#following-the-same-booking-through-the-code) for more detail.

## References

<a id="ref-1"></a>
**[1]** Paul Clements, Felix Bachmann, Len Bass, David Garlan, James Ivers, Reed Little, Paulo Merson, Robert Nord and Judith Stafford, *Documenting Software Architectures: Views and Beyond*, 2nd ed., Addison-Wesley Professional, 2010, ISBN 978-0-321-55268-6. [Publisher-hosted chapter excerpt](https://ptgmedia.pearsoncmg.com/images/9780321552686/samplepages/0321552687.pdf), prologue, sections P.1.1 and P.1.2. Accessed 4 November 2026.

<a id="ref-2"></a>
**[2]** Martin Fowler, "[Software Architecture Guide](https://martinfowler.com/architecture/)," 1 August 2019, sections "What is architecture?", "Why does architecture matter?" and "Application Architecture". Accessed 3 November 2026.

<a id="ref-3"></a>
**[3]** Martin Fowler, "[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)," 26 August 2015, discussion of presentation, domain logic and data access, and module interfaces. Accessed 3 November 2026.

<a id="ref-4"></a>
**[4]** Simon Brown, *The C4 model*, ["Abstractions"](https://c4model.com/abstractions), overview of software systems, containers, components and code. Accessed 15 November 2026.

<a id="ref-5"></a>
**[5]** Spring Projects contributors, *Spring PetClinic*, repository `spring-projects/spring-petclinic`, commit `500158f732419217507c7656904b8e6aa1bcc0d6`, <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/README.md" target="_blank" rel="noopener noreferrer">README.md</a>, sample application, and <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">VisitController.java</a> for the date check and save. Pinned source. Accessed in the local checkout, 3 November 2026.

<a id="ref-6"></a>
**[6]** London Museum, “[How Harry Beck revolutionised the Tube map](https://www.londonmuseum.org.uk/collections/london-stories/harry-beck-revolutionised-tube-map/).” Accessed 13 December 2026.
