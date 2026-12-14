---
layout: ../../layouts/ChapterLayout.astro
title: 'Clean Architecture'
description: "Switch between runtime calls and source dependencies to see how the booking core uses a persistence port."
---

Suppose a receptionist at the pet clinic tries to book a visit for today. The original [Spring PetClinic](../what-is-software-architecture/#about-the-spring-petclinic-example) controller rejects today and earlier dates. A web form, a file import and an automated test could all ask the same question: can this visit be booked? Clean Architecture puts that decision in a use case that can run independently of the web framework and the database. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

The booking code defines the storage operations it needs. A database adapter implements them. During a booking, the use case calls the adapter through that interface. A test can supply an in-memory store through the same interface and exercise the same rules.

## The Dependency Rule

Read the diagram from the centre outward. **Entities** hold business rules that can apply across applications. **Use cases** carry out tasks in a particular application, such as booking a visit. **Interface adapters** translate between the use case and a particular way of entering, displaying or storing data. **Frameworks and drivers** include the web framework, the database and the code that connects these tools to the application. <sup><a href="#ref-1">[1]</a></sup>

<figure class="architecture-figure">
  <div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Clean Architecture layers and inward source dependencies">
    <img src="../../diagrams/clean-architecture-layers.svg" width="800" height="555" alt="Four concentric circles. Frameworks and drivers surround interface adapters, use cases and entities. Source dependency arrows point inward toward business rules." />
  </div>
  <figcaption>The responsibility areas of Clean Architecture. Arrows show the permitted direction of source code dependencies. Own diagram based on the original description. <sup><a href="#ref-1">[1]</a></sup></figcaption>
</figure>

The arrows show which code may refer to which types. Across a boundary, source code dependencies point inward. For example, a controller may refer to a booking interface defined in the core. If the core accepted Spring MVC's form-validation result, it would acquire a dependency back on the web framework. The number of circles can vary. <sup><a href="#ref-1">[1]</a></sup>

Martin uses *Entities* for general business rules. In JPA, an entity is an object mapped to stored data. In our example, the booking rules live in the use case, while the existing JPA entities stay outside the core. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## Where the boundary falls in Spring PetClinic

In the official application, the controller checks the date and saves an updated owner. <sup><a href="#ref-2">[2]</a></sup> In our [layered version](../layered-architecture/), the controller delegates booking to a service, but that service still accepts a JPA-mapped `Visit` and calls `OwnerRepository`. Our Clean refactoring changes what the booking code needs to know about storage. It lives in the same application under `visits.clean`.

Suppose we want to change how visits are stored. Which part of the booking code would need to change? Follow the call to the JPA adapter, then look at which types the booking code actually names.

<div data-clean-booking-views>
  <section class="interaction clean-visit surface" data-clean-visit aria-labelledby="clean-visit-title" data-view="runtime" hidden>
    <h3 id="clean-visit-title">One booking, two views</h3>
    <p>Suppose the receptionist books a visit for tomorrow. Follow the call that saves the visit, then compare it with what each class needs to know in the source code.</p>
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
      <p data-evidence="runtime">The interactor calls <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L36" target="_blank" rel="noopener noreferrer"><code>visitStore.addVisit(ownerId, petId, date, description);</code></a> through the interface. Java resolves that single call through the interface to the JPA adapter's implementation.</p>
      <div data-evidence="dependency" hidden>
        <p>The interactor names <code>VisitStore</code>. The JPA adapter implements that interface, so its source code depends on the core.</p>
        <ul>
          <li><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L22" target="_blank" rel="noopener noreferrer"><code>private final VisitStore visitStore;</code></a></li>
          <li><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/persistence/JpaVisitStore.java#L25" target="_blank" rel="noopener noreferrer"><code>public class JpaVisitStore implements VisitStore</code></a></li>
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
      <figcaption>Source code dependencies in our Clean variant. Every arrow that crosses the boundary of the core points into it.</figcaption>
    </figure>
  </details>
</div>
<script type="module" src="../../interactions/clean-visit.js"></script>

The use case calls out to the persistence adapter at runtime. In the source code, the adapter depends on the core because it implements the interface defined there. This is **dependency inversion**. Martin illustrates the same idea with a presenter that receives use case results. Here it lets the core call storage through an interface it owns. <sup><a href="#ref-1">[1]</a></sup>

## The two interfaces of the core

The **input port**, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitUseCase.java#L20-L24" target="_blank" rel="noopener noreferrer"><code>BookVisitUseCase</code></a>, defines the booking operation a caller can use. The form supplies an owner ID, a pet ID, a date and a description. An import job could supply the same values.

The **output port** in our example describes what the use case needs from storage. Read the two methods as a question and an action. The first asks whether this owner has this pet. The second records a visit once the checks pass.

<p class="code-source"><span><strong>VisitStore.java</strong><small>Our refactoring</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/VisitStore.java#L20-L26" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitStore.java (opens in a new tab)">View on GitHub</a></p>

```java
public interface VisitStore {

    boolean petBelongsToOwner(int ownerId, int petId);

    void addVisit(int ownerId, int petId, LocalDate date, String description);

}
```

When the use case asks whether the pet belongs to the owner, it receives a boolean. The JPA adapter loads the owner to answer that question. The `Owner` object stays inside the adapter.

## Following one booking through the use case

<figure class="chapter-fun-fact" aria-label="A fictional conversation about visit dates">
  <img src="../../clinic/leo.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <figcaption class="chapter-speech-bubble surface surface-paper">
    <p><strong>Dr. Helen Leary</strong><br />“Suppose we only take bookings from the day after tomorrow. Where would we change that rule?”</p>
  </figcaption>
</figure>

An **interactor** is the class that carries out a use case. Start with the `if` that checks the date. For today or a missing date, the method stops before it asks storage about the pet. For tomorrow, it checks ownership before saving.

<p class="code-source"><span><strong>BookVisitInteractor.java</strong><small>Our refactoring</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L20-L39" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: BookVisitInteractor.java (opens in a new tab)">View on GitHub</a></p>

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

For a missing, current or past date, `InvalidVisitDateException` returns control to the caller. In the web flow, the controller still loads the owner and pet when it shows the form again. For a future date, only a positive ownership check reaches `addVisit`.

<aside class="chapter-note callout" aria-label="Booking detail">
  <p><strong>From the booking desk.</strong> In the original PetClinic, a <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L47-L52">new <code>Visit</code></a> starts with tomorrow's date. The date suggested by the form and the rule that accepts a submitted date are two decisions. For Helen's example, the Clean interactor is where we would change the rule. We would also check what date the form suggests.</p>
</aside>

The description follows a different path. The web adapter checks that it contains text and is at most 255 characters long. The interactor passes it to the store. A caller using the input port directly gets the date and ownership checks, but must arrange description validation if it needs the same feedback as the form.

## How the adapters carry out the booking

`CleanVisitController` receives a `VisitForm` and passes its date and description, together with the IDs from the URL, to the input port. If the interactor rejects the date, the controller attaches an error to the date field and shows the form again. A successful call returns normally, so the controller can redirect to the owner's page with a confirmation. Opening or redisplaying the form takes a separate path: the controller passes `OwnerRepository` to the shared form helper to load the owner and pet.

On the storage side, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/persistence/JpaVisitStore.java#L33-L46" target="_blank" rel="noopener noreferrer"><code>JpaVisitStore</code></a> implements both operations. For the ownership check it loads the owner and looks for the pet. To save, it loads the owner again, creates a JPA `Visit` from the values supplied by the core and saves the updated owner. That second lookup is a cost of this implementation. The check and save run without a shared transaction, so ownership can change between them.

The configuration below makes the choice of store explicit. Spring supplies the repository. The configuration wraps it in a `JpaVisitStore` and passes that adapter to the interactor's constructor. Passing the store in this way is **dependency injection**. The inversion is in the source code: `VisitStore` belongs to the core, and the adapter implements it. The test can use the same constructor to supply a different store.

<p class="code-source"><span><strong>CleanVisitConfiguration.java</strong><small>Our refactoring</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/config/CleanVisitConfiguration.java#L28-L31" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: CleanVisitConfiguration.java (opens in a new tab)">View on GitHub</a></p>

```java
@Bean
BookVisitUseCase bookVisitUseCase(OwnerRepository owners) {
    return new BookVisitInteractor(new JpaVisitStore(owners));
}
```

## What the boundary buys the pet clinic

In our test, an in-memory store knows that pet 7 belongs to owner 1. Booking that pet for tomorrow adds a visit. Trying to book the same pet for owner 2 raises an error and leaves the store empty. The test calls the same input port as the controller without starting Spring or a database. It checks the booking decision. Verifying the JPA mapping still needs a database test. The [Hexagonal Architecture chapter](../hexagonal-architecture/#a-second-driving-adapter-a-test) shows the actual test code.

For a small clinic with one form, the [layered service](../layered-architecture/) already gives a second caller a way to reuse the date rule. What the extra interfaces buy here is independence from the storage model. If the clinic changes how visits are stored, the interactor can stay the same as long as the new store honours the same contract. The team still has to implement and wire that store and account for any changes to the data or the pages that read it.

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">How could a test catch a dependency pointing outwards?</summary>
  <p>Imagine changing <code>VisitStore</code> to return a Spring Data <code>Page</code>. A booking test might still pass, but the core would now need Spring Data. The ArchUnit rule in the local fork's <code>CleanArchitectureTests</code> checks the compiled core for references to <code>org.springframework.data</code> and <code>jakarta.persistence</code>, including their subpackages. A passing test only rules out these direct dependencies.</p>
</details>

## References

<a id="ref-1"></a>
**[1]** Robert C. Martin, “[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html),” 13 August 2012, sections “The Dependency Rule,” “Entities,” “Use Cases,” “Interface Adapters,” “Frameworks and Drivers,” “Only Four Circles?,” “Crossing boundaries” and “What data crosses the boundaries.” Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `500158f732419217507c7656904b8e6aa1bcc0d6`, <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">original visit form handler</a> and <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L33-L45" target="_blank" rel="noopener noreferrer">mapped visit and form fields</a>. Accessed 18 November 2026.
