---
layout: ../../layouts/ChapterLayout.astro
title: 'Hexagonal Architecture / Ports and Adapters'
description: "Follow the same booking through input and output ports, with web, JPA and in-memory adapters."
---

A receptionist books a vaccination through a web form. A developer wants to test the same booking operation using a few lines of Java. Later, the clinic might decide to accept appointments imported from a file.

In the [Clean Architecture chapter](../clean-architecture/), we examined the direction of the dependencies in the booking code. Let’s now look at the same implementation from a different perspective. How can the web controller, an automated test and a future file importer all use the same booking logic?

**Hexagonal Architecture**, also known as **Ports and Adapters**, provides an approach to separating the application’s core functionality from the technologies used to interact with it. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

A port defines how the application interacts with its surroundings, while an adapter connects a particular technology or caller to that port. In our example, the same booking operation can be initiated through a web controller or an automated test, and the database adapter can be replaced with an in-memory implementation.

## Understanding ports and adapters

To understand Hexagonal Architecture, imagine drawing a boundary around the part of the Spring PetClinic application responsible for booking visits.

Inside this boundary, the application checks whether the requested date is valid and whether the selected pet belongs to the specified owner. Outside the boundary, we find the technologies that allow the application to receive requests and access stored information.

Whenever information needs to cross this boundary, the application requires a clearly defined way of interacting with the outside world. This is what we call a **port**. <sup><a href="#ref-1">[1]</a></sup>

An **adapter** connects a particular technology or external caller to that port. For example, a web controller translates an HTTP request into an operation that the application understands.

### Driving and driven adapters

To distinguish between the two types of adapters, consider who initiates the interaction.

When a receptionist submits the booking form, the web controller asks the application to book a visit. Since the controller initiates the interaction with the application, it is referred to as a **driving adapter**, sometimes also called a **primary adapter**.

During the booking process, the application itself needs to retrieve information about the selected pet. It therefore calls a persistence adapter, which accesses the database on its behalf. This is known as a **driven adapter** or **secondary adapter**. <sup><a href="#ref-1">[1]</a></sup>

The distinction depends on who initiates the interaction, even when information travels in both directions.

<aside class="chapter-fun-fact" aria-labelledby="why-a-hexagon">
<img src="../../clinic/rabbit.webp" width="540" height="540" alt="" loading="lazy" decoding="async" />
<div class="chapter-speech-bubble surface surface-paper">

<strong id="why-a-hexagon">Why a hexagon?</strong> Honeybees build hexagonal cells that fit together without leaving any gaps. A regular hexagonal grid also minimises the total boundary length when dividing a plane into regions of equal area. <sup><a href="#ref-2">[2]</a></sup>

Alistair Cockburn had a different reason for choosing the hexagon to illustrate this architecture. The shape provides enough space to arrange multiple ports around the application without suggesting a fixed hierarchy of layers. The number six itself has no architectural significance. An application can have as many ports as its interactions require. <sup><a href="#ref-1">[1]</a></sup>

Want to know more about hexagons? [Watch CGP Grey’s *Hexagons are the Bestagons*](https://www.youtube.com/watch?v=thOifuHs6eY).

</div>
</aside>

<a id="the-same-code-seen-as-ports-and-adapters"></a>

## Applying Hexagonal Architecture to the Spring PetClinic application

In the previous chapter, we examined why the `BookVisitInteractor` can store a visit without depending directly on `JpaVisitStore`.

Let's now look at the same implementation from a different perspective. Does a receptionist actually need to submit a web form for the booking logic to run? And do we need a database to find out whether that logic works?

<a href="#hexagonal-paths" data-caption-ref>The diagram below</a> shows two ways of using the same booking core. In the first, a web controller requests a booking and a JPA adapter stores the visit. In the second, an automated test requests a booking and an in-memory adapter records the result.

Which parts of the implementation have changed, and which have remained the same?

<figure class="architecture-figure" id="hexagonal-paths">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Ports and adapters diagram">
<img src="../../diagrams/hexagonal-ports.svg" width="1000" height="600" alt="A hexagon contains the application. On the left, the web controller and a test drive the port BookVisitUseCase. On the right, a JPA adapter and an in-memory adapter implement the port VisitStore." />
</div>
<figcaption>Our view of Cockburn’s ports and adapters in the <a href="https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean" target="_blank" rel="noopener noreferrer">Clean Architecture implementation</a>. <sup><a href="#ref-1">[1]</a></sup> The upper pair runs the web booking. The lower pair runs a test. Solid arrows show which port the callers use. Dashed arrows point from each storage adapter to the interface it implements. <a href="../../diagrams/hexagonal-ports.svg">Open the full diagram</a>.</figcaption>
</figure>

Both paths use the same booking logic. What changes is the way the operation is initiated and the way the application accesses stored information.

Notice that the dashed arrows on the right point towards the `VisitStore` interface. Both storage adapters implement an interface defined by the booking core, illustrating the principle of dependency inversion introduced in the Clean Architecture chapter. <sup><a href="#ref-3">[3]</a></sup>

<a href="#hexagonal-paths" data-caption-ref>The ports and adapters diagram</a> covers submitting a booking. Opening the form or showing it again after an error also needs the owner and pet for display. The controller passes `OwnerRepository` to the shared `VisitFormModel` helper for that lookup. This part of the web adapter still depends on the repository.

### The booking port

What information does a caller actually need to provide when requesting a booking?

The following interface defines how another part of the application can request a booking. Notice that the caller only needs to supply the booking details. There is no requirement to construct an HTTP request or establish a database connection.

<p class="code-source"><span><strong>BookVisitUseCase.java</strong><small>Our refactoring · Lines 20–24</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitUseCase.java#L20-L24" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: BookVisitUseCase.java lines 20 to 24 (opens in a new tab)">View on GitHub</a></p>

```java
public interface BookVisitUseCase {

    void bookVisit(int ownerId, int petId, LocalDate date, String description);

}
```

<a id="a-second-driving-adapter-a-test"></a>

## Using an automated test as a driving adapter

Since the booking port is independent of the web interface, we can initiate a booking directly from an automated test.

In the following example, the `setUp()` method creates an in-memory store containing a small set of test data. For this particular test, pet 7 belongs to owner 1. The store is then passed to the constructor of the `BookVisitInteractor`, using the same constructor injection as the JPA configuration.

The test can now request a booking through exactly the same operation that the web controller uses.

<p class="code-source"><span><strong>BookVisitInteractorTests.java</strong><small>Our tests · Lines 41–52</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/clean/BookVisitInteractorTests.java#L41-L52" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: BookVisitInteractorTests.java lines 41 to 52 (opens in a new tab)">View on GitHub</a></p>

```java
@BeforeEach
void setUp() {
    store = new InMemoryVisitStore();
    store.addPet(1, 7);
    bookVisit = new BookVisitInteractor(store);
}

@Test
void booksVisitForTomorrow() {
    bookVisit.bookVisit(1, 7, LocalDate.now().plusDays(1), "Vaccination");
    assertThat(store.visits).hasSize(1);
}
```

The test shown here verifies that a valid booking adds a visit to the store. The <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/clean/BookVisitInteractorTests.java#L54-L66" target="_blank" rel="noopener noreferrer">rejection tests</a> examine what happens when the requested date is invalid or the selected pet belongs to another owner. In both cases, the store stays empty.

A [separate mock test](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/clean/BookVisitInteractorTests.java#L68-L75) verifies that the interactor rejects today’s date before making any calls to the store.

These tests allow us to examine the booking rules independently of the web interface and the database. Form validation and database persistence require [separate tests](../architecture-comparison/#what-the-shared-tests-establish).

<a id="a-second-driven-adapter-memory-instead-of-a-database"></a>

## Replacing the database with an in-memory adapter

The <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/clean/InMemoryVisitStore.java#L26-L46" target="_blank" rel="noopener noreferrer"><code>InMemoryVisitStore</code></a> implements the same interface as the JPA adapter. Instead of retrieving owner records from a database, it uses the test data provided in memory. <sup><a href="#ref-1">[1]</a></sup>

Compare the following implementation of `addVisit()` with the [corresponding method in the JPA adapter](../clean-architecture/#how-the-adapters-carry-out-the-booking). In both cases, the booking logic calls the same operation.

<p class="code-source"><span><strong>InMemoryVisitStore.java</strong><small>Our tests · Lines 41–44</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/clean/InMemoryVisitStore.java#L41-L44" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: InMemoryVisitStore.java lines 41 to 44 (opens in a new tab)">View on GitHub</a></p>

```java
@Override
public void addVisit(int ownerId, int petId, LocalDate date, String description) {
    visits.add(petId + " " + date + " " + description);
}
```

In this implementation, an accepted booking simply adds an entry to a list. This is sufficient to verify that the booking operation requested the visit to be stored. Verifying that the correct database record is created still requires a test with the actual persistence adapter.

### Mocks and fakes

You may remember that the [layered implementation](../layered-architecture/#can-we-test-the-rule-without-a-database) used a mock repository to verify that an invalid date did not trigger a repository call.

The in-memory store used here serves a slightly different purpose. It provides a small, working implementation of the storage interface and allows the test to inspect the resulting data. This type of test double is commonly referred to as a **fake**. <sup><a href="#ref-4">[4]</a></sup>

## Choosing ports by purpose

Suppose the clinic introduces a feature that imports upcoming appointments from a file. Since the intention is still to book future visits, an import adapter could call the existing booking port for each row in the file.

Now consider a slightly different requirement. The clinic wants to digitise several years of appointment records from a paper archive.

Would it make sense to use the same booking operation?

The existing date rule would reject every historical visit. Although both features involve importing a file, they serve different business purposes. One creates future appointments, while the other records visits that have already taken place.

In this situation, the developers might introduce a separate operation with its own validation rules. The decision to introduce a new port or operation should therefore be guided by the purpose of the interaction. <sup><a href="#ref-1">[1]</a></sup>

## How does Hexagonal Architecture relate to Clean Architecture?

Hexagonal Architecture defines how the application connects to the outside world through ports and adapters, without prescribing how the code inside the core must be organised. A dedicated domain layer is useful when the business rules justify it. In this example, a use case and its ports form the core.

Throughout these two chapters, we’ve examined the same implementation of the booking process from different perspectives.

Clean Architecture helped us understand why the `VisitStore` interface belongs to the booking core and why the persistence adapter depends on that interface.

Hexagonal Architecture helped us understand how different callers can initiate the same booking operation and how different storage adapters can be connected to the application. <sup><a href="#ref-1">[1]</a></sup>

The two approaches share several architectural ideas. In fact, Robert C. Martin explicitly identifies Hexagonal Architecture as one of the approaches that influenced Clean Architecture. <sup><a href="#ref-3">[3]</a></sup>

In the next chapter, we’ll explore [Onion Architecture](../onion-architecture/), a related approach that places particular emphasis on the domain model. The [comparison chapter](../architecture-comparison/) brings all four approaches together.

## References

<a id="ref-1"></a>
**[1]** Alistair Cockburn, "[Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/)," 4 September 2005, sections "Intent," "Motivation," "Nature of the Solution" and "Application Notes." Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Thomas C. Hales, "[The Honeycomb Conjecture](https://arxiv.org/abs/math/9906042)," 8 June 1999, preprint. Accessed 13 December 2026.

<a id="ref-3"></a>
**[3]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," 13 August 2012, introduction and section "Crossing boundaries." Accessed 18 November 2026.

<a id="ref-4"></a>
**[4]** Martin Fowler, "[Test Double](https://martinfowler.com/bliki/TestDouble.html)," definitions of fakes and mocks. Accessed 15 December 2026.
