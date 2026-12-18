---
layout: ../../layouts/ChapterLayout.astro
title: 'Clean Architecture'
description: "Switch between runtime calls and source dependencies to see how the booking core uses a persistence port."
---

In the [previous chapter](../layered-architecture/), we moved the booking rules from the web controller into `VisitService`. A file importer could now use the same booking operation as the web form.

But why does the service need to know that saving a visit involves saving the updated owner record?

Suppose the clinic decides to store visits separately. Whether a visit has to take place in the future has nothing to do with how it is stored. Could we change the way the application saves a visit without having to modify the class that checks the booking rules?

**Clean Architecture**, introduced by Robert C. Martin, aims to keep the business rules of an application independent of technical details such as databases, user interfaces and frameworks. <sup><a href="#ref-1">[1]</a></sup>

To understand how this works, we need to take a closer look at the direction of dependencies within the code.

## TL;DR

Clean Architecture organises the code around the business rules of an application. Dependencies in the source code point towards the inner layers, allowing the business logic to remain independent of external technologies. In our example, the booking logic defines what it needs from storage, while a separate adapter provides the implementation.

## The Dependency Rule

At the heart of Clean Architecture is a principle that Robert C. Martin calls the **Dependency Rule**.

The rule states that dependencies in the source code must point inwards. Code in an outer layer may depend on code in an inner layer, while the inner layers remain unaware of the implementation details surrounding them. <sup><a href="#ref-1">[1]</a></sup>

To understand what this means in practice, start at the centre of <a href="#clean-dependency-rule" data-caption-ref>the Dependency Rule diagram</a> and work your way outwards.

<figure class="architecture-figure" id="clean-dependency-rule">
  <div class="clean-model surface">
    <img src="../../diagrams/clean-architecture-layers.svg" width="500" height="500" alt="Three source dependency arrows point inward from frameworks and drivers through interface adapters and use cases towards entities." />
    <dl>
      <dt>Frameworks and drivers</dt>
      <dd>These include the technologies used to run the application, such as Spring MVC and the database infrastructure.</dd>
      <dt>Interface adapters</dt>
      <dd>These translate information between the application and external technologies. Examples include <code>CleanVisitController</code> and <code>JpaVisitStore</code>.</dd>
      <dt>Use cases</dt>
      <dd>These implement application-specific operations. In our example, <code>BookVisitInteractor</code> coordinates the date and ownership checks.</dd>
      <dt>Entities</dt>
      <dd>These represent the most general business rules. In a veterinary clinic, they could describe the behaviour of owners, pets and visits.</dd>
    </dl>
  </div>
  <figcaption>Our illustration of Robert C. Martin’s Dependency Rule, applied to the <a href="https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean" target="_blank" rel="noopener noreferrer">Clean Architecture implementation</a>. The arrows show allowed source dependencies. <sup><a href="#ref-1">[1]</a></sup> <a href="https://blog.cleancoder.com/uncle-bob/images/2012-08-13-the-clean-architecture/CleanArchitecture.jpg">View Martin’s original diagram</a>.</figcaption>
</figure>

Imagine that the class responsible for booking visits depended directly on `JpaVisitStore`. This class uses Jakarta Persistence (JPA) to map Java objects such as a visit to rows in database tables. The booking logic would then depend on a technical implementation located in an outer layer.

According to the Dependency Rule, that dependency would point in the wrong direction.

Instead, the booking logic defines an interface called `VisitStore`. The database adapter implements this interface and provides the functionality the booking operation requires.

### What does an entity represent?

If you’re familiar with Spring and JPA, you may be wondering why the `Visit` class from the original Spring PetClinic application is missing from the centre of <a href="#clean-dependency-rule" data-caption-ref>the Dependency Rule diagram</a>.

The term **entity** has different meanings depending on the context. In the original Spring PetClinic application, Jakarta Persistence (JPA) maps the `Visit` entity to the `visits` table. In Clean Architecture, an entity represents fundamental business rules and behaviour. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

In our simplified implementation, the booking rules are contained within the use case itself. The JPA entities remain outside the booking core, where they are used to retrieve and store information.

<a id="where-the-boundary-falls-in-spring-petclinic"></a>

## Applying Clean Architecture to the Spring PetClinic application

In the original Spring PetClinic application, the web controller checks the visit date and saves the updated owner record. <sup><a href="#ref-2">[2]</a></sup> In our [layered implementation](../layered-architecture/), these responsibilities are delegated to a service that still works with the existing Spring Data repository and JPA entities.

In our Clean Architecture implementation, we take this separation a step further. The booking logic only needs to know which operations are available to it. The details of how those operations are implemented remain outside the booking core.

When the receptionist books a visit, the `BookVisitInteractor` eventually needs to store it in the database. To do so, it calls the `addVisit()` method defined by `VisitStore`.

In the running application, this call reaches `JpaVisitStore`, the adapter responsible for storing the visit.

But if the interactor calls the database adapter, doesn't that mean the booking core depends on the adapter?

<div data-clean-booking-views>
  <section class="interaction clean-visit surface" data-clean-visit aria-labelledby="clean-visit-title" data-view="runtime" hidden>
    <h3 id="clean-visit-title">One booking, two views</h3>
    <p>Use the two views below to follow the same booking. First, look at which method is called while the application is running. Then switch to the <strong>source code dependencies</strong> and examine which classes and interfaces refer to one another.</p>
    <p>Pay particular attention to the boundary between the booking core and the persistence adapter. The example traces a booking for tomorrow without running Java or saving a visit.</p>
    <div class="interaction-controls" role="group" aria-label="Diagram view">
      <button type="button" class="choice-control" data-show-view="runtime" aria-pressed="true">Runtime call</button>
      <button type="button" class="choice-control" data-show-view="dependency" aria-pressed="false">Source dependencies</button>
    </div>
    <div class="clean-visit-graph" aria-hidden="true">
      <div class="clean-visit-core surface surface-paper">
        <span class="clean-visit-region">Booking core</span>
        <div class="clean-visit-core-flow">
          <code class="clean-visit-node surface">BookVisitInteractor</code>
          <span class="clean-visit-edge"><span data-core-relation>calls through</span></span>
          <code class="clean-visit-node surface">VisitStore</code>
        </div>
      </div>
      <span class="clean-visit-edge clean-visit-crossing"><span data-boundary-relation>dispatches to</span></span>
      <div class="clean-visit-adapter surface surface-neutral">
        <span class="clean-visit-region">Persistence adapter</span>
        <code class="clean-visit-node surface">JpaVisitStore</code>
      </div>
    </div>
    <div class="interaction-result" role="status">
      <p data-evidence="runtime">During a booking, the <code>BookVisitInteractor</code> makes the following call through the <code>VisitStore</code> interface. <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L36" target="_blank" rel="noopener noreferrer"><code>visitStore.addVisit(ownerId, petId, date, description);</code></a> In the running application, Java executes the corresponding method in <code>JpaVisitStore</code>, which handles the database operation.</p>
      <div data-evidence="dependency" hidden>
        <p>The <code>BookVisitInteractor</code> only refers to the <code>VisitStore</code> interface for storage. Since <code>JpaVisitStore</code> implements that interface, the database adapter depends on the booking core.</p>
        <ul>
          <li><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L22" target="_blank" rel="noopener noreferrer"><code>private final VisitStore visitStore;</code></a></li>
          <li><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/persistence/JpaVisitStore.java#L25" target="_blank" rel="noopener noreferrer"><code>public class JpaVisitStore implements VisitStore</code></a></li>
        </ul>
      </div>
    </div>
  </section>
  <details class="architecture-detail surface surface-paper" data-clean-details open>
    <summary class="disclosure-control">View the full dependency diagram</summary>
    <figure class="architecture-figure" id="clean-visit-fallback">
      <div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Source dependencies in the Clean booking variant">
        <img src="../../diagrams/clean-dependencies.svg" width="1000" height="580" alt="CleanVisitController uses the input port BookVisitUseCase. BookVisitInteractor implements it and uses the output port VisitStore. JpaVisitStore implements VisitStore and uses OwnerRepository and the JPA entities. All dependencies that cross the core boundary point into it." />
      </div>
      <figcaption>Source dependencies in our Clean Architecture implementation. Every arrow that crosses the boundary of the core points into it.</figcaption>
    </figure>
  </details>
</div>
<script type="module" src="../../interactions/clean-visit.js"></script>

The interactor knows that `VisitStore` provides an `addVisit()` method, but it doesn't need to know which class implements it. In our running application, `JpaVisitStore` provides that implementation.

This explains why the method call can reach the database adapter at runtime even though the source code dependency points towards the booking core.

This is an example of **dependency inversion**. By allowing the booking core to define the interface it requires, we can keep the business logic independent of the particular technology used to store visits. <sup><a href="#ref-1">[1]</a></sup>

## Input and output ports

So far, we’ve focused on how the booking core communicates with the database. However, the core also needs a way to receive booking requests from the outside world.

In our implementation, these two interactions are represented by two interfaces, commonly referred to as ports.

### The input port

The <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitUseCase.java#L20-L24" target="_blank" rel="noopener noreferrer"><code>BookVisitUseCase</code></a> interface defines how another part of the application can request a booking. The web controller supplies the owner ID and pet ID from the URL, along with the visit date and description from the form. A future file importer could provide exactly the same information.

### The output port

The `VisitStore` interface defines the operations that the booking core requires from storage. As you read through the interface below, notice that it describes two specific needs. The application must be able to verify pet ownership and record an accepted visit.

<p class="code-source"><span><strong>VisitStore.java</strong><small>Our refactoring · Lines 20–26</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/VisitStore.java#L20-L26" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitStore.java lines 20 to 26 (opens in a new tab)">View on GitHub</a></p>

```java
public interface VisitStore {

    boolean petBelongsToOwner(int ownerId, int petId);

    void addVisit(int ownerId, int petId, LocalDate date, String description);

}
```

When the booking operation checks whether a pet belongs to an owner, it receives a simple `boolean` value. The persistence adapter may need to retrieve an entire owner record to answer that question, but the booking core never needs to work with that record directly.

## Following one booking through the use case

In Clean Architecture, the class responsible for carrying out a use case is often referred to as an **interactor**. In our example, the `BookVisitInteractor` implements the operation defined by the `BookVisitUseCase` interface.

As you read through the method below, try to identify the two conditions that must be satisfied before the application can save a visit.

<p class="code-source"><span><strong>BookVisitInteractor.java</strong><small>Our refactoring · Lines 20–39</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L20-L39" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: BookVisitInteractor.java lines 20 to 39 (opens in a new tab)">View on GitHub</a></p>

```java
public class BookVisitInteractor implements BookVisitUseCase {

    private final VisitStore visitStore;

    public BookVisitInteractor(VisitStore visitStore) {
        this.visitStore = visitStore;
    }

    @Override
    public void bookVisit(int ownerId, int petId, LocalDate date, String description) {
        if (date == null || !date.isAfter(LocalDate.now())) {
            throw new InvalidVisitDateException(date);
        }
        if (!visitStore.petBelongsToOwner(ownerId, petId)) {
            throw new IllegalArgumentException("Pet with id " + petId + " not found for owner with id " + ownerId);
        }
        visitStore.addVisit(ownerId, petId, date, description);
    }

}
```

The interactor first checks whether the requested date is present and lies in the future. If the date is invalid, it throws an `InvalidVisitDateException` before making any calls to the store.

Once the date has been accepted, the interactor asks the store whether the selected pet belongs to the specified owner. Only when both checks have passed does it call `addVisit()`.

Notice that the interactor can make these decisions without knowing how the booking request was submitted or how the visit will eventually be stored.

<aside class="chapter-note callout" aria-label="Booking detail">
  <p><strong>From the booking desk.</strong> In the original Spring PetClinic application, a <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L47-L52">new <code>Visit</code></a> starts with tomorrow’s date. If the clinic starts requiring two days’ notice, we’ll need to change the rule in the interactor and check the date suggested by the form separately.</p>
</aside>

Unlike the date and ownership checks, the validation of the visit description takes place in the web adapter. It checks that the description contains text and does not exceed 255 characters. The interactor itself simply passes the description to the store. A caller using the input port directly gets the date and ownership checks, but must arrange description validation if it needs the same feedback as the form.

## How the adapters carry out the booking

### The web adapter

The `CleanVisitController` receives the information submitted through the booking form and passes it to the input port. If the interactor rejects the requested date, the controller translates the exception into an error message beside the date field. After a successful booking, it redirects the receptionist to the owner’s page.

Opening the form or displaying it again after an error follows a separate path. The controller passes `OwnerRepository` to the shared `VisitFormModel` helper to retrieve the owner and pet information required for display.

### The persistence adapter

On the other side of the application, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/persistence/JpaVisitStore.java#L33-L46" target="_blank" rel="noopener noreferrer"><code>JpaVisitStore</code></a> implements the operations defined by `VisitStore`.

To verify ownership, the adapter retrieves the owner record and searches for the selected pet. When saving a visit, it retrieves the owner again, creates a JPA `Visit` object and saves the updated owner record.

As you examine the following code, look for the point at which the values supplied by the booking core are converted into a JPA entity.

<p class="code-source"><span><strong>JpaVisitStore.java</strong><small>Our refactoring · Lines 38–46</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/persistence/JpaVisitStore.java#L38-L46" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: JpaVisitStore.java lines 38 to 46 (opens in a new tab)">View on GitHub</a></p>

```java
@Override
public void addVisit(int ownerId, int petId, LocalDate date, String description) {
    Owner owner = owners.findById(ownerId).orElseThrow();
    Visit visit = new Visit();
    visit.setDate(date);
    visit.setDescription(description);
    owner.addVisit(petId, visit);
    owners.save(owner);
}
```

In our implementation, the owner record is retrieved twice: once when checking pet ownership and again when saving the visit. Since these operations do not share a single database transaction, the pet’s ownership could change between them.

### Connecting the core to the adapter

We’ve now seen that the booking core depends on an interface and that the persistence adapter implements it. But how does the application know which implementation to use?

The following configuration shows how Spring provides the repository, creates the `JpaVisitStore` adapter and passes it to the constructor of the `BookVisitInteractor`.

<p class="code-source"><span><strong>CleanVisitConfiguration.java</strong><small>Our refactoring · Lines 28–31</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/config/CleanVisitConfiguration.java#L28-L31" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: CleanVisitConfiguration.java lines 28 to 31 (opens in a new tab)">View on GitHub</a></p>

```java
@Bean
BookVisitUseCase bookVisitUseCase(OwnerRepository owners) {
    return new BookVisitInteractor(new JpaVisitStore(owners));
}
```

Passing the adapter to the interactor through its constructor is an example of **dependency injection**.

How does **dependency injection** differ from **dependency inversion**? Suppose we passed `OwnerRepository` directly to the interactor through its constructor. We would still be using dependency injection, but the interactor would now depend on a Spring Data interface.

In our implementation, the interactor depends on `VisitStore`, an interface defined by the booking core. The persistence adapter implements that interface. This is where dependency inversion comes in.

## What are the benefits of this separation?

One of the most immediate benefits becomes apparent when testing the booking operation. Instead of connecting to a database, we can provide an implementation of `VisitStore` that keeps its records in memory.

This allows us to test the complete booking use case with a known set of owners and pets, without starting Spring or a database. The [Hexagonal Architecture chapter](../hexagonal-architecture/#a-second-driving-adapter-a-test) examines this test in more detail.

The separation also makes it possible to change how visits are stored while keeping the booking logic unchanged, provided that the new implementation fulfils the same contract.

However, these additional interfaces and adapters introduce their own maintenance costs. For a small application with a single booking form and relatively simple rules, a layered service may already provide sufficient separation.

### How can we verify the Dependency Rule?

Imagine a developer changes the `VisitStore` interface to return a `Page` object from Spring Data. The existing booking tests might still pass, even though the booking core now depends on a persistence framework.

To catch dependencies like this, we use **ArchUnit**, a tool that checks compiled Java classes against architecture rules we define in tests.

<p class="code-source"><span><strong>CleanArchitectureTests.java</strong><small>Our tests · Lines 25–34</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/CleanArchitectureTests.java#L25-L34" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: CleanArchitectureTests.java lines 25 to 34 (opens in a new tab)">View on GitHub</a></p>

```java
@Test
void coreDoesNotReferencePersistenceFrameworks() {
    var core = new ClassFileImporter().importPackages("org.springframework.samples.petclinic.visits.clean.core");
    noClasses().that()
        .resideInAPackage("..visits.clean.core..")
        .should()
        .dependOnClassesThat()
        .resideInAnyPackage("org.springframework.data..", "jakarta.persistence..")
        .check(core);
}
```

The rule in `CleanArchitectureTests` checks the compiled booking core for direct references to `org.springframework.data` and `jakarta.persistence`, including their subpackages. It helps us enforce this particular architectural constraint, although passing the test alone does not guarantee that every aspect of Clean Architecture has been implemented correctly.

## References

<a id="ref-1"></a>
**[1]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," 13 August 2012, sections "The Dependency Rule," "Entities," "Use Cases," "Interface Adapters," "Frameworks and Drivers," "Only Four Circles?," "Crossing boundaries" and "What data crosses the boundaries." Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">original visit form handler</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L33-L45" target="_blank" rel="noopener noreferrer">mapped visit and form fields</a>. Accessed 15 December 2026.
