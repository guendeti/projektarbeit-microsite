---
layout: ../../layouts/ChapterLayout.astro
title: 'What is software architecture?'
description: "Use a visit booking rule to see how responsibilities, boundaries and dependencies shape software architecture."
---

Where would you look for the rule that decides whether a pet can visit the clinic on a particular day? Would you expect to find it in the booking form, somewhere in the application’s business logic or perhaps even in the database?

The answer depends on how the developers have organised the software. This is where software architecture comes into play. It describes the parts of a software system, the responsibilities they take on and the relationships between them. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## TL;DR

A clinic can check a date directly in its booking form or place that check somewhere other parts of the application can use it. As soon as the same rule applies to both booking and rescheduling a visit, the consequences of that decision become much easier to see.

## What makes a decision architectural?

Imagine a receptionist booking a visit for a pet. The receptionist selects the pet, enters a date and adds a short description. Before saving the visit, the application checks whether the details are valid.

Now suppose the clinic decides to close on Wednesdays. To prevent anyone from booking a visit on that day, the developers add a check to the booking form. This solves the immediate problem.

But what happens if, a week later, a receptionist reschedules an existing appointment for a Wednesday?

Although booking and rescheduling both involve choosing a date, they are two different operations. In our example, rescheduling uses a separate form, so the check added to the booking form never runs. As a result, the receptionist can still schedule a visit for a day when the clinic is closed.

To prevent this, we could repeat the check in both places or keep it in a part of the application that both operations use. Either choice affects how the code is organised and where a future change to the rule would have to be made.

So, does that make it an architectural decision? That depends on how important the rule is and how much of the application the decision affects. There is no strict dividing line between architecture and other design decisions. <sup><a href="#ref-2">[2]</a></sup>

## Responsibilities, boundaries and dependencies

Let’s return to the example of the clinic closing on Wednesdays. To book a visit, the application needs to receive the booking details, check whether the clinic is open on the requested date and save the visit if everything is valid. Each of these tasks is what we call a **responsibility**. <sup><a href="#ref-3">[3]</a></sup>

We could handle all three responsibilities directly in the booking form. However, as we’ve just seen, this becomes inconvenient when another operation, such as rescheduling, needs to apply the same rule.

Instead, imagine that we move the check into a separate function. The booking form passes the requested date to that function and receives an answer indicating whether the clinic is open. The form remains responsible for handling the receptionist’s input, while the function is responsible for checking the opening days.

By separating these responsibilities, we’ve introduced a **boundary**. The form only needs to know how to ask whether a date is allowed. It doesn’t need to know how the clinic’s opening days are determined. <sup><a href="#ref-3">[3]</a></sup>

This also introduces a **dependency**. Both the booking and rescheduling forms now rely on the same function to check a date. The function itself, however, doesn’t need to know anything about either form. As a result, we can test the Wednesday rule without opening a browser or filling in a single field. <sup><a href="#ref-3">[3]</a></sup>

### Understanding abstraction

So far, we’ve looked at individual responsibilities and how they relate to one another. But imagine trying to show every class, function and dependency in an entire application on a single diagram. How easy would it be to find the information you actually need?

To understand this problem, consider the two maps below. Imagine you’re travelling from A to E. Each line represents a different train route. Where do you change trains? Try finding the answer on the left, then on the right.

<figure class="architecture-figure">
  <img class="analogy-diagram" src="../../diagrams/transit-abstraction.svg" width="600" height="236" alt="Two maps of the same fictional network. The solid line connects A, B and C. The dashed line connects D, B and E. In the schematic view the lines are straightened and the interchange at B stays the same." loading="lazy" decoding="async" />
  <figcaption>In our fictional network, take the solid A–C line to B and change to the dashed D–E line. Both maps give you the same answer.</figcaption>
</figure>

The map on the right leaves out the bends in the tracks. You can still plan your journey, though you’d struggle to work out how far to walk between stations. Choosing which details to keep for a particular question is called **abstraction**.

<aside class="chapter-fun-fact" aria-labelledby="when-less-detail">
  <img src="../../clinic/bird.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="when-less-detail">When less detail makes a better map</strong><br />
    Harry Beck's London Underground map, first published in 1933, prioritised connections over geographical accuracy. By leaving out unnecessary details, the map made it easier to navigate the network. <sup><a href="#ref-4">[4]</a></sup> The same choice matters in software. A diagram that explains an outage can leave out the class that checks a date.</p>
  </div>
</aside>

Now try applying the same idea to the booking process. Suppose you want to understand why the clinic can no longer save visits when its database goes offline. A diagram showing the clinic application, the database and the connection between them may already tell you what you need to know.

Adding a box for every Java class would make that connection harder to spot. Just as a railway map can leave out the bends in the tracks, an architecture diagram can leave out implementation details that are irrelevant to the question at hand.

The purpose of abstraction is to make the information that matters easier to see.

## Understanding architectural trade-offs

Let’s return to the clinic’s opening days. If the clinic decides to open on Wednesdays again, a shared function gives the developers a single place to update the rule. However, it also introduces another piece of code that developers need to understand and maintain.

If the booking form were the only place that needed this rule, keeping the check directly in the form might be perfectly reasonable. Once rescheduling, recurring appointments and other operations need to follow the same rule, sharing that logic becomes increasingly valuable.

This is an example of an **architectural trade-off**. A decision that simplifies one aspect of a system can make another more complicated. Which option makes sense depends on the circumstances. <sup><a href="#ref-1">[1]</a></sup>

We encounter similar trade-offs when deciding how to organise an entire system.

Imagine the team responsible for visit bookings is ready to release a new feature, while another team is still redesigning the vet directory. If both features belong to the same application, the developers need to make sure that the unfinished work stays out of the release.

Deploying the two parts independently could make this easier. However, once parts of the system run separately, we also need to consider how they exchange information and what happens when something goes wrong.

**Who should have access to which information?**

Suppose the service responsible for visits needs to verify that a pet belongs to the selected owner. The service managing owner records could confirm that relationship without sharing unrelated personal information, such as the owner’s phone number or address.

**What happens if only part of a booking succeeds?**

Imagine that booking a visit also involves reserving a treatment room. If the visit is saved successfully but the room reservation fails, the clinic is left with an appointment without a room. The system needs a way to handle situations like this, for example by cancelling the appointment or retrying the reservation.

Similar decisions arise when we look inside a single application. For example, should a developer have to start a database just to test whether the clinic accepts a particular date?

One approach is to let the booking code receive the object it uses to access stored data. During a test, we can then provide a simple substitute for the real database implementation. This technique is known as **dependency injection**. <sup><a href="#ref-7">[7]</a></sup>

A related question is who defines the interface used to access that data. In [Clean Architecture](../clean-architecture/), the booking logic defines what it needs from storage, and the database adapter implements that interface. This illustrates a principle known as **dependency inversion**. <sup><a href="#ref-8">[8]</a></sup>

We’ll explore both concepts in more detail when we look at the different application architectures.

<a id="about-the-spring-petclinic-example"></a>

In the original Spring PetClinic application, the controller checks whether a supplied date is later than today. <sup><a href="#ref-6">[6]</a></sup> The Wednesday rule is a hypothetical extension. See [how we use the Spring PetClinic application](../../topics/foundations/#how-we-use-petclinic) to distinguish the original code from our examples.

Throughout this chapter, we’ve made decisions about where a rule belongs, how different parts of the code depend on one another and whether parts of a system should be deployed independently.

Although all of these decisions concern software architecture, they address different aspects of a system. In the next chapter, we’ll explore this distinction by looking at **system architecture** and **application architecture**. <sup><a href="#ref-5">[5]</a></sup>

## References

<a id="ref-1"></a>
**[1]** Paul Clements, Felix Bachmann, Len Bass, David Garlan, James Ivers, Reed Little, Paulo Merson, Robert Nord and Judith Stafford, *Documenting Software Architectures: Views and Beyond*, 2nd ed., Addison-Wesley Professional, 2010, ISBN 978-0-321-55268-6. [Publisher-hosted chapter excerpt](https://ptgmedia.pearsoncmg.com/images/9780321552686/samplepages/0321552687.pdf), prologue, sections P.1.1 and P.1.2. Accessed 4 November 2026.

<a id="ref-2"></a>
**[2]** Martin Fowler, "[Software Architecture Guide](https://martinfowler.com/architecture/)," 1 August 2019, sections "What is architecture?", "Why does architecture matter?" and "Application Architecture". Accessed 3 November 2026.

<a id="ref-3"></a>
**[3]** Martin Fowler, "[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)," 26 August 2015, discussion of presentation, domain logic and data access, and module interfaces. Accessed 3 November 2026.

<a id="ref-4"></a>
**[4]** London Museum, "[How Harry Beck revolutionised the Tube map](https://www.londonmuseum.org.uk/collections/london-stories/harry-beck-revolutionised-tube-map/)." Accessed 13 December 2026.

<a id="ref-5"></a>
**[5]** Simon Brown, *The C4 model*, "[Abstractions](https://c4model.com/abstractions)," overview of software systems, containers, components and code. Accessed 15 November 2026.

<a id="ref-6"></a>
**[6]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md" target="_blank" rel="noopener noreferrer">README.md</a>, sample application, and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">VisitController.java</a> for the date check and save. Accessed 15 December 2026.

<a id="ref-7"></a>
**[7]** Martin Fowler, "[Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html)," 23 January 2004, section "Forms of Dependency Injection." Accessed 15 December 2026.

<a id="ref-8"></a>
**[8]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," 13 August 2012, section "Crossing boundaries." Accessed 15 December 2026.
