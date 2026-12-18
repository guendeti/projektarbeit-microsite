---
layout: ../../layouts/ChapterLayout.astro
title: 'Modular Monolith'
description: "Compare two reminder designs to see how module interfaces hide implementation details in a single deployable system."
---

As the pet clinic grows, the staff would like to introduce a new feature. To reduce the number of missed appointments, the application should automatically send pet owners a text message the day before each visit.

Implementing this reminder feature might seem straightforward. Since the application already stores the owner’s phone number, the developers could simply retrieve it from the owner record. But what happens when an owner asks the clinic to send reminders to a different number?

Ideally, the reminder functionality should only need to know how to request the appropriate phone number, not how that number is stored or selected. This would allow the developers to change the way contact details are managed without having to modify the reminder code.

This is where a **modular monolith** can be particularly useful. It allows developers to organise the system’s functionality into modules with clearly defined responsibilities and interfaces, reducing dependencies between them while continuing to deploy them together as a single application.

## TL;DR

A modular monolith consists of modules that communicate through defined interfaces while being deployed together as a single unit. Each module can hide its internal implementation details from the others. In our pet clinic example, the reminder module simply asks the owner module for a particular phone number, without needing to know how that number is stored or selected.

## What makes a useful module boundary?

Let’s consider two possible ways of implementing the reminder feature. In both cases, the application needs to determine which phone number the reminder should be sent to. The difference lies in which module is responsible for making that decision.

As you compare the two designs in <a href="#reminder-designs" data-caption-ref>the reminder diagram</a>, consider which modules would need to be modified so pet owners could provide a separate phone number for appointment reminders.

<figure class="architecture-figure" id="reminder-designs">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Two reminder designs">
<img src="../../diagrams/modular-reminder-designs.svg" width="860" height="306" alt="Two possible reminder designs. On the left, the reminder gets an owner record and reads its contact fields. On the right, the reminder asks the owner module for contact details, and the owner module reads them from storage." />
</div>
<figcaption>Two designs for a hypothetical reminder feature. Which design allows the clinic to introduce a separate phone number for appointment reminders without changing the reminder code?</figcaption>
</figure>

In the design on the left, the reminder module accesses the owner record directly and reads the phone number from a particular field. If the structure of that record changes, the developers may also need to update the reminder code.

In the design on the right, the reminder module simply provides an owner ID and asks the owner module for the appropriate contact details. The owner module can then decide whether to return the primary phone number or a separate number reserved for reminders.

This is an example of **information hiding**. The owner module keeps the details of how contact information is stored and selected within its own boundary. As long as its interface remains compatible, the reminder module can continue working without modification. <sup><a href="#ref-1">[1]</a></sup>

When looking at the interfaces between modules, we can distinguish between provided and required interfaces. The owner module offers an operation that allows other modules to request contact details. This is part of its **provided interface**. The reminder module, on the other hand, depends on this operation to send reminders, making it part of its **required interface**. <sup><a href="#ref-2">[2]</a></sup>

By clearly defining how modules interact, developers can change the internal implementation of one module without necessarily having to modify the others.

<aside class="chapter-fun-fact" aria-label="Modular monolith analogy">
  <img src="../../clinic/leo.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper lunchbox">
    <img src="../../clinic/lunchbox.webp" width="540" height="540" alt="" loading="lazy" decoding="async" />
    <div>
      <p>Think of a lunchbox with several compartments. Each compartment keeps its contents separate, yet you still carry the entire lunchbox with you.</p>
      <p>A modular monolith follows a similar idea. Individual modules keep their responsibilities separate and interact through defined interfaces, while the application as a whole is still deployed as a single unit.</p>
    </div>
  </div>
</aside>

To make our hypothetical reminder feature more concrete, let’s look at what the interface between the two modules could look like in Java. Since both modules run within the same application, the reminder module can request the contact details through an ordinary Java method call.

<p class="code-source"><span><strong>ReminderContacts.java</strong><small>Proposed interface</small></span></p>

```java
public interface ReminderContacts {
    String phoneNumberFor(int ownerId);
}
```

If an owner chooses a different phone number for appointment reminders, the owner module can simply adjust how it selects that number. This allows the reminder module to continue calling the same method without needing access to the entire owner record.

## Module boundaries in the Spring PetClinic application

Having explored the benefits of clearly defined module boundaries in our hypothetical reminder feature, let’s see to what extent the original Spring PetClinic application already follows these ideas.

The `owner` package contains the functionality related to owners, pets and visits, while the `vet` package handles the vet directory. Although both packages use the shared `Person` class from the `model` package, they do not directly import classes from each other. <sup><a href="#ref-3">[3]</a></sup> In <a href="#petclinic-package-structure" data-caption-ref>the package diagram</a>, you can see the dependencies between the four packages. Note that all four packages belong to the same application.

<figure class="architecture-figure" id="petclinic-package-structure">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Modular monolith diagram">
<img src="../../diagrams/modular-structure.svg" width="960" height="470" alt="Four packages in the original Spring PetClinic. Arrows from owner and vet point to model. There are no imports between owner and vet, or between system and the other three packages." />
</div>
<figcaption>Package structure of the original Spring PetClinic application. The arrows indicate direct dependencies between packages. <sup><a href="#ref-3">[3]</a></sup></figcaption>
</figure>

The existing package structure gives us a good starting point for defining module boundaries. However, organising code into separate packages is not enough to ensure clear boundaries between them. We also need to define which classes and methods can be accessed from outside a package and which should remain internal. <sup><a href="#ref-1">[1]</a></sup>

For example, `VisitController` is package-private, meaning that it cannot be accessed directly from other packages. `OwnerRepository`, on the other hand, is public and allows other parts of the application to retrieve and save owner records. <sup><a href="#ref-3">[3]</a></sup>

Does grouping related classes into packages already make an application a modular monolith?

A package gives us a way to organise code and restrict access to certain classes. However, developers still need to decide which functionality a module should make available to other modules and which implementation details it should keep to itself.

In our reminder example, both `OwnerRepository` and `ReminderContacts` could be public interfaces. The difference is how much the reminder module needs to know about the owner module to do its job.

### Enforcing module boundaries

Defining module boundaries is one thing, but how can we make sure that developers continue to respect them as the application grows?

One way to check whether developers respect these boundaries is through automated tests. In our refactored version of the Spring PetClinic application, we use **Spring Modulith** to examine the module structure.

You may notice that the following test lists five modules, although the previous diagram showed only four. The diagram represents the original application. In our refactored version, we've added a separate `visits` module containing the booking implementations we'll explore in the application architecture section. <sup><a href="#ref-2">[2]</a></sup>

<p class="code-source"><span><strong>ModularityTests.java</strong><small>Our tests · Lines 29–40</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/ModularityTests.java#L29-L40" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: ModularityTests.java lines 29 to 40 (opens in a new tab)">View on GitHub</a></p>

```java
private final ApplicationModules modules = ApplicationModules.of(PetClinicApplication.class);

@Test
void detectsTheExpectedModules() {
    assertThat(modules.stream().map(ApplicationModule::getIdentifier).map(Object::toString)).contains("owner",
            "vet", "model", "system", "visits");
}

@Test
void verifiesModularStructure() {
    modules.verify();
}
```

The first test checks that Spring Modulith identifies the expected modules. The second calls `verify()` to detect structural violations, such as circular dependencies between modules. If such a violation is introduced, the test fails.

While these tests can help enforce architectural boundaries, they cannot tell us whether an interface is well designed. In our reminder example, for instance, it is still up to the developers to decide whether the reminder module should receive an entire owner record or just the phone number it needs.

<aside class="chapter-fun-fact" aria-labelledby="shopify-monolith-example">
  <img src="../../clinic/dog.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="shopify-monolith-example">A real-world example: Shopify</strong><br />
    When one module relies on another module’s private code, even a small change to that code can break both modules. To catch these dependencies early, Shopify’s engineers built a tool called Packwerk. It checked the code in Shopify’s monolith and flagged references to private classes during code review, giving developers a chance to fix the problem before merging their changes. <sup><a href="#ref-5">[5]</a></sup></p>
    <p>A similar tool could warn us if the reminder module used an internal class from the owner module to look up a phone number. We could then switch to the public <code>phoneNumberFor()</code> method we introduced earlier.</p>
  </div>
</aside>

## When is a modular monolith a good choice?

A modular monolith is particularly useful when an application has grown to the point where developers need clearer boundaries between features, but the team still benefits from deploying and operating a single application.

In our reminder example, the developers can change how contact details are stored without having to modify the reminder module. However, these changes still require deploying the entire application.

What if the clinic eventually needs to scale the booking functionality independently or release changes to it without deploying the rest of the application? These are two reasons to consider the architecture we’ll explore next, [microservices](../microservices/). <sup><a href="#ref-4">[4]</a></sup>

## References

<a id="ref-1"></a>
**[1]** Paul Clements, Felix Bachmann, Len Bass, David Garlan, James Ivers, Reed Little, Paulo Merson, Robert Nord and Judith Stafford, *Documenting Software Architectures: Views and Beyond*, 2nd ed., Addison-Wesley Professional, 2010, ISBN 978-0-321-55268-6. [Publisher-hosted chapter excerpt](https://ptgmedia.pearsoncmg.com/images/9780321552686/samplepages/0321552687.pdf#page=54), prologue, section P.4.1, p. 30. Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Spring Modulith team, *Spring Modulith Reference Documentation*, version 2.1.1, "[Fundamentals](https://github.com/spring-projects/spring-modulith/blob/2.1.1/src/docs/antora/modules/ROOT/pages/fundamentals.adoc)" (provided and required interfaces). Accessed 17 November 2026.

<a id="ref-3"></a>
**[3]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`. <a href="https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic" target="_blank" rel="noopener noreferrer">Application packages</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Owner.java#L50" target="_blank" rel="noopener noreferrer">Owner</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/vet/Vet.java#L45" target="_blank" rel="noopener noreferrer">Vet</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L43" target="_blank" rel="noopener noreferrer">VisitController</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/OwnerRepository.java#L36" target="_blank" rel="noopener noreferrer">OwnerRepository</a>. Accessed 15 December 2026.

<a id="ref-4"></a>
**[4]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," 25 March 2014, introduction and "Componentization via Services." Accessed 17 November 2026.

<a id="ref-5"></a>
**[5]** Philip Müller, "[Under Deconstruction: The State of Shopify’s Monolith](https://shopify.engineering/shopify-monolith)," Shopify Engineering, 16 September 2020. Accessed 13 December 2026.
