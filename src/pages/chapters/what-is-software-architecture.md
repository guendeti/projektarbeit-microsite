---
layout: ../../layouts/ChapterLayout.astro
title: 'What is software architecture?'
description: "Use a visit booking rule to see how responsibilities, boundaries and dependencies shape software architecture."
---

Where would you look for the rule that decides whether Leo the cat can visit the clinic on a particular day? Would you expect to find it in the booking form, somewhere in the application’s business logic or perhaps even in the database?

The answer depends on how the developers have organised the software. This is where software architecture comes into play. It describes the parts of a software system, the responsibilities they take on and the relationships between them. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## TL;DR

Software architecture describes how software is organised and how its parts work together. For example, keeping a booking rule in one shared location rather than repeating it in multiple places can make the application easier to maintain and test. However, every architectural decision involves trade-offs, and adding structure is only worthwhile if it serves a purpose.

## What makes a decision architectural?

When a receptionist books a visit for a pet, several things happen. The receptionist selects the pet, enters a date and adds a short description. Before saving the visit, the application checks whether the details are valid.

What if the clinic decides to close on Wednesdays? To prevent anyone from booking a visit on that day, the developers add a check to the booking form.

But what happens if, a week later, a receptionist reschedules an existing appointment for a Wednesday?

In our example, rescheduling a visit is handled in a separate form. Since the developers only added the date check to the booking form, the receptionist can still reschedule an appointment to a day when the clinic is closed.

To solve this problem, we could add the same check to the rescheduling form. Another option would be to move the rule into a shared part of the application that both forms use. While the first approach duplicates the logic, the second gives developers a single place to maintain it.

Is this already an architectural decision? Well, moving a single date check into a separate method may have little impact on the rest of the application.

But what if the developers decide that all booking rules should be kept in one place and that every part of the application responsible for booking or rescheduling visits should use them? This decision now affects how several parts of the application are organised and how they depend on one another.

There is no strict dividing line between architecture and other design decisions. What matters is how significant a decision is for the software and how it affects its future development. <sup><a href="#ref-2">[2]</a></sup>

<a id="about-the-spring-petclinic-example"></a>

In the original Spring PetClinic application, the controller checks whether a supplied date is later than today. <sup><a href="#ref-6">[6]</a></sup> The Wednesday rule is a hypothetical extension. See [how we use the Spring PetClinic application](../../topics/foundations/#how-we-use-petclinic) to distinguish the original code from our examples.

## Responsibilities, boundaries and dependencies

Let’s continue with the example of the clinic closing on Wednesdays. When a receptionist books a visit, the application has several tasks to perform. It needs to receive the booking details, check whether the clinic is open on the requested date and, if everything is valid, save the visit.

In software architecture, we refer to these tasks as **responsibilities**. <sup><a href="#ref-3">[3]</a></sup>

One way to organise the software would be to let the booking form handle all three responsibilities. However, as we’ve just seen, this becomes inconvenient when another part of the application needs to perform the same check.

Rather than making each form responsible for knowing the clinic’s opening days, we could give that responsibility to a separate piece of code, such as a function. Whenever a form needs to check a date, it simply passes the date to this function and receives an answer.

This separation introduces what we call a **boundary**. The booking form needs to know how to use the function, but it doesn’t need to know how the function determines whether the clinic is open. This means the developers could change the opening days without changing the booking form itself. <sup><a href="#ref-3">[3]</a></sup>

Of course, the booking form now relies on the function to perform its task. In software architecture, we call this a **dependency**. Both the booking and rescheduling forms depend on the function. The function, on the other hand, does not depend on either form. <sup><a href="#ref-3">[3]</a></sup>

Why is this useful? Apart from having a single place to maintain the rule, developers can now test it independently, without opening a browser or actually filling in a booking form.

### Understanding abstraction

We’ve just seen how responsibilities can be distributed across different parts of an application and how dependencies arise between them. But what if we tried to show every class, function and dependency in an entire application on a single diagram? How easy would it be to find the information you actually need?

To understand this problem, consider <a href="#railway-maps" data-caption-ref>the railway maps</a>. Your task is to travel from A to E. Each line represents a different train route. Where do you change trains? Try finding the answer on the left, then on the right.

<figure class="architecture-figure" id="railway-maps">
  <img class="analogy-diagram" src="../../diagrams/transit-abstraction.svg" width="600" height="236" alt="Two maps of the same fictional network. The solid line connects A, B and C. The dashed line connects D, B and E. In the schematic view the lines are straightened and the interchange at B stays the same." loading="lazy" decoding="async" />
  <figcaption>In our fictional network, take the solid A–C line to B and change to the dashed D–E line. Both maps give you the same answer.</figcaption>
</figure>

The map on the right leaves out the bends in the tracks. You can still plan your journey, though you’d struggle to work out how far to walk between stations. The idea is to focus on the details that matter for a particular purpose while leaving out the rest. This is called **abstraction**.

<aside class="chapter-fun-fact" aria-labelledby="when-less-detail">
  <img src="../../clinic/bird.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="when-less-detail">When less detail makes a better map</strong><br />
    Harry Beck’s London Underground map, first published in 1933, prioritised connections over geographical accuracy. By leaving out unnecessary details, the map made it easier to navigate the network. <sup><a href="#ref-4">[4]</a></sup></p>
  </div>
</aside>

Now try applying the same idea to the booking process. For example, you might want to understand why the clinic can no longer save visits when its database goes offline. A diagram showing the clinic application, the database and the connection between them may already tell you what you need to know. Adding a box for every Java class would make that connection harder to spot. Just as a railway map can leave out the bends in the tracks, an architecture diagram can leave out implementation details that are irrelevant to the question at hand.

The purpose of abstraction is to make the information that matters easier to see.

## Understanding architectural trade-offs

Let’s return to the clinic’s opening days. If the clinic ever decides to open on Wednesdays, a shared function gives the developers a single place to update the rule. However, it also introduces an additional piece of code that developers need to understand and maintain.

If the booking form were the only place that needed this rule, keeping the check directly in the form might be perfectly reasonable. Once rescheduling, recurring appointments and other operations need to follow the same rule, sharing that logic becomes increasingly valuable.

This is an example of an **architectural trade-off**. A decision that simplifies one aspect of a system can make another more complicated. Which option makes sense depends on the circumstances. <sup><a href="#ref-1">[1]</a></sup>

Similar trade-offs arise when deciding how to organise an entire software system.

Consider a situation where the team responsible for visit bookings is ready to release a new feature, while another team is still redesigning the vet directory. If both features belong to the same application, the developers need to make sure that the unfinished work stays out of the release. Deploying the two parts independently could make this easier. However, once parts of the system run separately, we also need to consider how they exchange information and what happens when something goes wrong.

**Who should have access to which information?**

The application responsible for visits may need to verify that a pet belongs to the selected owner. The application managing owner records could confirm that relationship without sharing unrelated personal information, such as the owner’s phone number or address.

**What happens if only part of a booking succeeds?**

The pet clinic might eventually want to extend the booking process to include treatment room reservations. If the visit is saved successfully but the room reservation fails, the clinic is left with an appointment without a room. The system needs a way to handle situations like this, for example by cancelling the appointment or retrying the reservation.

Architectural decisions also affect how easily developers can test individual parts of an application. Should a developer have to start a database just to check whether the application rejects an invalid booking date? Ideally, no. The booking date could be governed by a business rule that can be tested independently of how the application stores its data.

In practice, the booking code might still need to retrieve an owner’s record from the database. But instead of creating its own database access object, it could receive that object from the outside. During a test, developers could then provide a substitute that returns sample data without actually connecting to a database. This technique is known as **dependency injection**. <sup><a href="#ref-7">[7]</a></sup>

Another important decision is how the booking code depends on the database. Does it need to know which database technology is being used, or is it enough to know which operations are available?

Since the booking rules are unrelated to the database technology, the booking logic does not necessarily need to know how the data is stored. In [Clean Architecture](../clean-architecture/), for example, the booking logic defines an interface that describes what it needs from storage. A separate database adapter implements that interface and handles the technical details. This illustrates a principle known as **dependency inversion**. <sup><a href="#ref-8">[8]</a></sup>

Both techniques can make the booking logic easier to test and modify, but they can also introduce additional complexity. We’ll explore when they are useful in the chapters on application architecture.

We have now looked at where business rules belong, how different parts of the code depend on each other and whether parts of a system should be deployed independently. Although all of these decisions concern software architecture, they address different aspects of the software. In the next chapter, we’ll explore this distinction by looking at **system architecture** and **application architecture**. <sup><a href="#ref-5">[5]</a></sup>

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
