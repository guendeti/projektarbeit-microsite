---
layout: ../../layouts/ChapterLayout.astro
title: 'Modular Monolith'
description: "Compare two reminder designs to see how module interfaces hide implementation details in a single deployable system."
---

As the veterinary clinic grows, the staff would like to introduce a new feature. To reduce the number of missed appointments, the application should automatically send pet owners a text message the day before each visit.

Implementing this feature might seem straightforward. The application already stores the owner’s phone number, so why not simply read it from the owner record?

But what happens when an owner asks the clinic to send reminders to a different number?

This is where a **modular monolith** can be particularly useful. It allows developers to divide an application into modules with clearly defined responsibilities and interfaces while continuing to deploy the entire application as a single unit.

## TL;DR

A modular monolith consists of modules that communicate through defined interfaces. Each module can hide its internal implementation details from the others. In our example, the reminder module can request the appropriate contact details without knowing how the owner module stores or selects them.

## What makes a useful module boundary?

Let’s consider two possible ways of implementing the reminder feature. In both cases, the application needs to determine which phone number should receive the reminder. The difference lies in which module is responsible for making that decision.

As you compare the two designs below, consider what would need to change if the clinic introduced a separate phone number specifically for appointment reminders.

<figure class="architecture-figure">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Two reminder designs">
<img src="../../diagrams/modular-reminder-designs.svg" width="860" height="306" alt="Two possible reminder designs. On the left, the reminder gets an owner record and reads its contact fields. On the right, the reminder asks the owner module for contact details, and the owner module reads them from storage." />
</div>
<figcaption>Two designs for a hypothetical reminder feature. If the clinic moves the phone number, which design lets the reminder code stay as it is?</figcaption>
</figure>

In the design on the left, the reminder module accesses the owner record directly and reads the phone number from a particular field. If the structure of that record changes, the developers may also need to update the reminder code.

In the design on the right, the reminder module simply provides an owner ID and asks the owner module for the appropriate contact details. The owner module can decide whether to return the primary phone number or a separate number reserved for reminders.

This is an example of **information hiding**. The owner module keeps the details of how contact information is stored and selected within its own boundary. As long as its interface remains compatible, the reminder module can continue working without modification. <sup><a href="#ref-1">[1]</a></sup>

We can describe this interface from two different perspectives. The owner module offers an operation that other modules can use, which makes it part of its **provided interface**. The reminder module relies on that operation to perform its own work, making it part of its **required interface**. <sup><a href="#ref-2">[2]</a></sup>

Since both modules run within the same application, the reminder module can request the contact details through an ordinary Java method call.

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

This is a proposed extension to the Spring PetClinic application. The runnable booking examples remain unchanged.

What might such an interface look like in Java? The following **proposed interface** shows how the owner module could provide the contact details required by the reminder module.

```java
public interface ReminderContacts {
    String phoneNumberFor(int ownerId);
}
```

If an owner chooses a different phone number for appointment reminders, the owner module can adjust how it selects that number. The reminder module continues to call the same method without needing access to the entire owner record.

## Module boundaries in the Spring PetClinic application

Having explored a hypothetical reminder feature, let’s look at how the original Spring PetClinic application is actually organised.

The `owner` package contains the functionality related to owners, pets and visits, while the `vet` package handles the vet directory. Neither package directly imports classes from the other, although both rely on the shared `Person` class in the `model` package. <sup><a href="#ref-3">[3]</a></sup>

In the diagram below, each arrow indicates that one package uses code from another. All four packages belong to the same application.

<figure class="architecture-figure">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Modular monolith diagram">
<img src="../../diagrams/modular-structure.svg" width="960" height="470" alt="Four packages in the original Spring PetClinic. Arrows from owner and vet point to model. There are no imports between owner and vet, or between system and the other three packages." />
</div>
<figcaption>Imports between the four packages directly below the main application package. Each arrow points to the package whose code is used. Own diagram based on the original Spring PetClinic code. <sup><a href="#ref-3">[3]</a></sup></figcaption>
</figure>

The package structure gives us a starting point for defining module boundaries. However, the way other parts of the application can interact with a module also depends on which classes and methods it exposes. <sup><a href="#ref-1">[1]</a></sup>

For example, `VisitController` is package-private, while `OwnerRepository` is public and allows other parts of the application to retrieve and save owner records. <sup><a href="#ref-3">[3]</a></sup>

Returning to our reminder example, the reminder module only needs access to the appropriate contact details. Providing a dedicated operation for this purpose allows the owner module to retain control over how those details are retrieved and stored.

### Enforcing module boundaries

Defining module boundaries is one thing. How can we make sure that developers continue to respect them as the application grows?

In our refactored version of the Spring PetClinic application, we use **Spring Modulith** to verify the module structure through automated tests. Our implementation introduces an additional `visits` module alongside the four packages shown in the original application. <sup><a href="#ref-2">[2]</a></sup>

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

The first test checks that Spring Modulith identifies the expected modules. The second calls `verify()` to detect structural violations, such as circular dependencies between modules.

These tests can help enforce architectural boundaries. However, deciding whether the reminder module should receive an entire owner record or just a phone number remains the responsibility of the developers designing the interface.

## When is a modular monolith a good choice?

A modular monolith is particularly useful when an application has grown to the point where developers need clearer boundaries between features, but the team still benefits from deploying and operating a single application.

In our clinic example, the developers can change how contact details are stored without having to modify the reminder module. Both modules, however, are still deployed together.

What if the clinic eventually needs to scale the booking functionality independently or release changes to it without deploying the rest of the application? These are two reasons to consider the architecture we’ll explore next, [microservices](../microservices/). <sup><a href="#ref-4">[4]</a></sup>

<aside class="chapter-fun-fact" aria-labelledby="shopify-monolith-example">
  <img src="../../clinic/dog.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="shopify-monolith-example">A real-world example: Shopify</strong><br />
    When one module relies on another module’s private code, even a small change to that code can break both modules. To catch these dependencies early, Shopify’s engineers built a tool called Packwerk. It checked the Ruby code in Shopify’s monolith and flagged references to private classes during code review, giving developers a chance to fix the problem before merging their changes. <sup><a href="#ref-5">[5]</a></sup></p>
    <p>In our Java example, a similar tool could warn us if the reminder module used an internal class from the owner module to look up a phone number. We could then switch to the public <code>phoneNumberFor()</code> method we introduced earlier.</p>
  </div>
</aside>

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
