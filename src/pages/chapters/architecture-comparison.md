---
layout: ../../layouts/ChapterLayout.astro
title: 'Architecture comparison'
description: "Compare how the original Spring PetClinic application and three refactored implementations validate and store the same booking."
---

Throughout the previous chapters, we’ve explored several ways of organising the code behind a single booking process.

From the receptionist’s perspective, very little has changed. The booking form looks the same, and attempting to book a visit for today produces a validation error in all four implementations when the request reaches the application.

Behind the form, however, the responsibilities are distributed quite differently.

In this chapter, we’ll compare the original Spring PetClinic application with our three refactored implementations and examine how these differences affect the way developers understand, modify and test the booking logic. All four implementations run in one application. Clean and Hexagonal Architecture describe the same implementation from two perspectives.

## TL;DR

Different architectures can produce the same visible behaviour while organising the underlying code in very different ways. Comparing the booking implementations shows how the placement of business rules, the direction of dependencies and the choice of interfaces affect maintainability and testability. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

## Where is the booking date checked?

Suppose the veterinary clinic decides to change its booking policy. From now on, appointments must be booked at least two days in advance.

Before making any changes, a developer needs to answer a simple question. Where is the existing date rule implemented?

Follow the booking process in each of the four implementations below. The highlighted class indicates where the date check takes place.

<figure class="decision-map">
  <figcaption>The highlighted class checks the date in each implementation. Storage calls are omitted.</figcaption>
  <ol>
    <li><a href="../monolith/#how-the-application-records-a-visit">Original</a><div><mark>VisitController</mark></div></li>
    <li><a href="../layered-architecture/">Layered</a><div><span>Controller</span><mark>VisitService</mark></div></li>
    <li><a href="../clean-architecture/">Clean / Hexagonal</a><div><span>Controller</span><mark>BookVisitInteractor</mark></div></li>
    <li><a href="../onion-architecture/">Onion</a><div><span>Controller</span><span>VisitBookingService</span><mark>PetOwner</mark></div></li>
  </ol>
</figure>

Although all four implementations currently reject a visit scheduled for today, the responsibility for making that decision moves from the controller to a service, a use case or a domain object.

The following table compares how each implementation verifies ownership, interacts with storage and allows the booking logic to be tested without a database.

<div class="table-scroll" data-scroll-label="Booking responsibilities and tests">

| Implementation | Who checks ownership? | How does storage enter the code? | Test without a database |
| --- | --- | --- | --- |
| Original | Controller looks up the pet on the owner | Controller calls `OwnerRepository` | Test how the controller handles an invalid date using a mock repository |
| Layered | Service looks up the pet on the owner | Service calls `OwnerRepository` | Call the service with a mock |
| Clean / Hexagonal | Interactor asks `VisitStore` | A JPA adapter implements the core’s port | Supply an in-memory store |
| Onion | `PetOwner` checks its pet IDs | Application service uses `PetOwnerRepository` | Give the owner a fixed date and pet IDs |

</div>

## Following the same booking through the code

To understand how these differences affect the execution of a booking, let’s compare two scenarios involving an existing owner and one of their registered pets. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

In the first scenario, the receptionist attempts to book a visit for today. In the second, the receptionist selects a valid date in the future.

As you compare the implementations, pay attention to when the application retrieves the owner record and which part of the code decides whether the visit can be saved.

<div class="table-scroll responsive-comparison" data-scroll-label="Booking outcomes by implementation">
  <table role="table" aria-labelledby="following-the-same-booking-through-the-code">
    <thead role="rowgroup">
      <tr role="row">
        <th scope="col" role="columnheader">Implementation</th>
        <th scope="col" role="columnheader">What happens when the date is today?</th>
        <th scope="col" role="columnheader">What happens with a future date and the right pet?</th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row">
        <th scope="row" role="rowheader"><a href="#ref-1">Original Spring PetClinic</a></th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Today</span>Spring MVC has already loaded the owner and pet. The controller adds an error to the date field and returns the form.</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Future date and the right pet</span>The controller calls <code>owner.addVisit</code> and saves the owner through <code>OwnerRepository</code>.</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader"><a href="../layered-architecture/#reading-the-dependencies">Layered</a></th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Today</span><code>VisitService</code> rejects the date before it looks up the owner. The controller turns the exception into a form error.</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Future date and the right pet</span>The service loads the owner, checks the pet, adds the visit and saves the owner.</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader"><a href="../clean-architecture/#where-the-boundary-falls-in-spring-petclinic">Clean</a> and <a href="../hexagonal-architecture/#the-same-code-seen-as-ports-and-adapters">Hexagonal</a></th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Today</span><code>BookVisitInteractor</code> rejects the date before it calls <code>VisitStore</code>.</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Future date and the right pet</span>The interactor asks the store whether the pet belongs to the owner, then calls <code>addVisit</code>. The JPA adapter does the database work.</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader"><a href="../onion-architecture/#reading-the-rings">Onion</a></th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Today</span><code>VisitBookingService</code> first loads a <code>PetOwner</code>. The domain object rejects the date, so the service never asks the repository to add the visit.</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Future date and the right pet</span>The domain object returns a <code>NewVisit</code>. The service hands that value to the repository to be stored.</td>
      </tr>
    </tbody>
  </table>
</div>

### What happens when the date is missing?

Although the four implementations behave similarly when a valid or invalid date is supplied, the [form checks](#reproduce-the-form-checks) reveal an important difference when the date is missing.

In the original Spring PetClinic application, a newly created `Visit` object is initialised with [tomorrow’s date](https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L47-L52). If the booking request omits the `date` parameter entirely, this default value is retained. <sup><a href="#ref-1">[1]</a></sup>

If the request contains an empty date field, however, the default value is cleared. In our tests using H2, the original application saved the visit without a date. <sup><a href="#ref-2">[2]</a></sup>

All three refactored implementations reject both requests. We deliberately introduced stricter date validation in these implementations. Each of the architectural approaches would allow either validation policy. <sup><a href="#ref-2">[2]</a></sup>

### What do the refactored implementations have in common?

All three refactored implementations move the responsibility for checking the booking date out of the web controller. However, they differ in how the booking logic interacts with the rest of the application.

The layered service depends directly on the existing Spring Data repository. In the Clean, Hexagonal and Onion examples, the booking logic defines the interfaces it needs, while the outer adapters provide the implementations. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

In each case, a successful booking eventually reaches the database. What changes is which parts of the source code need to know about the database technology.

The starting point of a test matters too. In the Onion variant, a **domain test** can construct an owner and supply a fixed value for today. Calling the full **application service** for the same date still requires an owner lookup.

In the layered and Clean variants, an invalid date stops the service or interactor before its first lookup. In all three web variants, however, showing the form again after an error can still require the controller to load the owner and pet details.

The description constraints remain on the form object. A caller that invokes a booking method directly must arrange that validation if it needs the same feedback as the receptionist.

### Comparing the date checks in Java

The following code excerpts show how each implementation checks the requested visit date. As you compare them, consider where today’s date comes from, how a missing date is handled and which dependencies are required to execute the check.

<div class="rule-grid">
<section class="rule-sample">
  <h4>Original · controller</h4>

<p class="code-source"><span><strong>VisitController.java</strong><small>Original Spring PetClinic · Lines 100–102</small></span><a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L100-L102" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitController.java lines 100 to 102 (opens in a new tab)">View on GitHub</a></p>

```java
if (visit.getDate() != null && !visit.getDate().isAfter(LocalDate.now())) {
    result.rejectValue("date", "typeMismatch.visitDate");
}
```

A supplied date that is too early becomes a field error. A null date skips this condition.

</section>

<section class="rule-sample rule-after-assignment">
  <h4>Layered · service</h4>

<p class="code-source"><span><strong>VisitService.java</strong><small>Our refactoring · Lines 35–38</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered/VisitService.java#L35-L38" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitService.java lines 35 to 38 (opens in a new tab)">View on GitHub</a></p>

```java
LocalDate date = visit.getDate();
if (date == null || !date.isAfter(LocalDate.now())) {
    throw new InvalidVisitDateException(date);
}
```

The service reads the date from a Visit. A missing date also raises an exception.

</section>

<section class="rule-sample">
  <h4>Clean and Hexagonal · use case</h4>

<p class="code-source"><span><strong>BookVisitInteractor.java</strong><small>Our refactoring · Lines 30–32</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L30-L32" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: BookVisitInteractor.java lines 30 to 32 (opens in a new tab)">View on GitHub</a></p>

```java
if (date == null || !date.isAfter(LocalDate.now())) {
    throw new InvalidVisitDateException(date);
}
```

The date arrives as a method argument. The interactor reads the system clock before it calls the store.

</section>

<section class="rule-sample">
  <h4>Onion · domain object</h4>

<p class="code-source"><span><strong>PetOwner.java</strong><small>Our refactoring · Lines 33–35</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwner.java#L33-L35" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: PetOwner.java lines 33 to 35 (opens in a new tab)">View on GitHub</a></p>

```java
if (date == null || !date.isAfter(today)) {
    throw new InvalidVisitDateException(date);
}
```

The caller supplies today. A test can fix the reference date without changing the system clock.

</section>

</div>

## Where would you change the booking rule?

Let’s return to the clinic’s new requirement. Appointments must now be booked at least two days in advance.

Using the Clean and Onion implementations, try to answer the following questions before revealing the suggested solution.

- Which class would you modify in each implementation?
- Which test would you extend to verify the new rule?
- How would you demonstrate that tomorrow is rejected while the day after tomorrow is accepted?

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">Compare your answer</summary>
  <ul>
    <li>In Clean and Hexagonal, change the <a href="../clean-architecture/#following-one-booking-through-the-use-case">date check in <code>BookVisitInteractor</code></a>. Use <a href="../hexagonal-architecture/#a-second-driving-adapter-a-test"><code>BookVisitInteractorTests</code></a> as the starting point. Call the booking port with a known owner and pet in the in-memory store. Check that tomorrow raises <code>InvalidVisitDateException</code> and leaves the store unchanged. Check that the day after tomorrow adds the expected visit. This exercises the use case without Spring or JPA.</li>
    <li>In Onion, change the <a href="../onion-architecture/#how-the-domain-decides-whether-to-accept-a-visit">date check in <code>PetOwner</code></a>. Use <a href="../onion-architecture/#testing-the-centre-on-its-own"><code>PetOwnerTests</code></a> as the starting point. Pass a fixed value for <code>today</code> to the domain object. Check that tomorrow is rejected and that the day after tomorrow returns the expected <code>NewVisit</code>. This exercises the rule without a repository.</li>
  </ul>
  <p>These tests cover the rule. If the change also applies to the form, check its suggested date, minimum and error message separately. <code>VisitFormModel</code> sets the minimum for all three variants, so a change for Clean and Onion needs to account for Layered separately.</p>
</details>

<a id="what-the-shared-tests-establish"></a>

## How do we verify that the implementations behave consistently?

Refactoring an application involves more than moving code between classes. We also need to verify that the operations continue to behave as intended.

To compare the three refactored implementations, we’ve introduced a shared set of automated tests. Each implementation is tested using the same booking scenarios and sample data. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

For example, consider a visit scheduled for tomorrow where the selected pet belongs to a different owner. In the sample database, pet 2 belongs to owner 2. The following test attempts to book that pet for owner 1.

<p class="code-source"><span><strong>VisitBookingVariantsTests.java</strong><small>Our tests · Lines 143–147</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L143-L147" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitBookingVariantsTests.java lines 143 to 147 (opens in a new tab)">View on GitHub</a></p>

```java
@ParameterizedTest
@ValueSource(strings = { "layered", "clean", "onion" })
void rejectsPetOfAnotherOwner(String name) {
    assertRejected(name, 1, 2, LocalDate.now().plusDays(1));
}
```

The [shared rejection check](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L84-L108) verifies the exact exception type. It then flushes pending writes, clears the persistence context and checks that the rows in H2 remain unchanged. Since several ownership errors can produce the same exception type, the choice of test data matters.

[A successful booking](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L110-L123) must add exactly one visit with the expected pet, date and description.

<a id="reproduce-the-form-checks"></a>

### Testing the booking forms

Testing a service directly does not necessarily tell us how the application behaves when a receptionist submits a form. The web framework also processes the submitted values, applies validation constraints and determines how errors are displayed.

To examine the complete request, we use [`BookingRequestTests`](https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/BookingRequestTests.java). These tests submit requests through `MockMvc` and subsequently inspect the records stored in the H2 database outside an enclosing test transaction. They distinguish an omitted date parameter from an empty field and check that rejected requests leave no matching row.

To run the tests in our Spring Boot 4.2.0 fork, use `./mvnw -Dtest=BookingRequestTests test` or, on Windows, `.\mvnw.cmd -Dtest=BookingRequestTests test`.

### What the tests cannot guarantee

There are limits to what these tests establish. In the Clean and Onion implementations, the persistence adapter retrieves the owner record again when saving the visit. None of the three booking operations defines a shared transaction around the entire sequence of checks and database operations.

What would happen if another receptionist transferred the pet to a different owner between the ownership check and the save operation?

Answering this question would require an explicit policy for concurrent updates and additional tests that reproduce such a situation.

## Which architecture would we choose for the veterinary clinic?

Having compared the different implementations, which architecture would we actually choose for the veterinary clinic?

With a single booking form and a relatively simple date rule, the original controller may already be sufficient, provided that the date validation is improved. Introducing additional interfaces and adapters would increase the amount of code the developers need to maintain without necessarily solving an immediate problem.

However, the answer changes as the requirements evolve.

### The clinic introduces a file import

A layered service would allow the web form and the file importer to share the same booking operation. As long as both entry points can work with the existing `Visit` model, this provides a relatively straightforward solution. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

### The booking logic needs to be independent of storage

The Clean and Hexagonal implementation allows the developers to test the complete booking operation using an in-memory store. This becomes particularly useful when the team wants to keep the business logic independent of the existing persistence technology. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-4">[4]</a></sup> <sup><a href="#ref-5">[5]</a></sup>

### The business rules become more complex

If the clinic introduces additional rules concerning owners, pets and appointments, a dedicated domain model may become worthwhile. The Onion implementation illustrates how related rules can be expressed and tested directly within a domain object. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-4">[4]</a></sup> <sup><a href="#ref-6">[6]</a></sup>

These examples illustrate why the choice of architecture depends on the requirements of the application, the complexity of its business logic and the changes the development team expects to encounter.

<a id="choosing-on-both-levels"></a>

## Combining system and application architecture

At the beginning of this site, we distinguished between [system architecture](../scs-and-isa/#comparing-the-system-architectures) and application architecture. We can now bring these two perspectives together.

A small veterinary clinic could operate a [modular monolith](../modular-monolith/) while using a layered architecture internally. The developers would benefit from clearly defined module boundaries and reusable booking logic while continuing to deploy a single application.

A larger organisation might decide to operate Visits as an independently deployable service and organise its internal code using Clean Architecture. The booking rules could then be tested with an [in-memory adapter](../hexagonal-architecture/#a-second-driven-adapter-memory-instead-of-a-database), while the service communicates with other systems through defined interfaces.

The same Clean Architecture implementation could also be used within a monolith. Choosing how to deploy an application does not automatically determine how its internal code should be organised.

## Trying the variants yourself

If you’d like to explore the differences yourself, you can run all four booking implementations locally using our fork of the Spring PetClinic application.

All four versions share the same Spring Boot application, form template and H2 database. This allows you to book a visit through one implementation and view it alongside visits created through the others.

Follow the <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/README.md#visit-booking-demo" target="_blank" rel="noopener noreferrer">start instructions in our PetClinic fork</a> to run the application with its default sample data. Run `./mvnw spring-boot:run` or, on Windows, `.\mvnw.cmd spring-boot:run`.

On `http://localhost:8080`, open one of the following paths to book a visit for Leo, George Franklin’s cat. The Clean and Hexagonal chapters use the same route. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

<div class="table-scroll">

| Version | Path for Leo's booking form |
| --- | --- |
| Original | `/owners/1/pets/1/visits/new` |
| Layered | `/layered/owners/1/pets/1/visits/new` |
| Clean and Hexagonal | `/clean/owners/1/pets/1/visits/new` |
| Onion | `/onion/owners/1/pets/1/visits/new` |

</div>

For a visible comparison, enter tomorrow's date and a short description. A successful submission returns to the owner page. To follow a rejected request even when the browser prevents choosing today, run <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitVariantControllersTests.java" target="_blank" rel="noopener noreferrer"><code>VisitVariantControllersTests</code></a>. Its date-error case submits today directly to each variant. The [booking comparison](#following-the-same-booking-through-the-code) shows where each variant rejects the date.

## Design challenge: expanding to twelve clinics

The veterinary clinic has expanded to twelve locations. A dedicated development team is now responsible for the booking functionality and needs to release changes independently of the other systems.

Receptionists must also be able to continue working when the system responsible for owner records is temporarily unavailable. The clinic is willing to accept pending booking requests during an outage, but the management team has yet to decide whether appointments can be confirmed using ownership information from the previous day.

How would you design the system?

- Which parts of the software would you deploy independently?
- How would you organise the booking logic within the application?
- How would you test the booking rules without a database?
- What should happen when the owner records are unavailable?
- Which disadvantages would you accept, and why?

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">If the clinic requires a fresh ownership check</summary>
  <p>Deploy Visits separately. Keep the date rule in a Clean use case and test it with an in-memory store. Save a pending request during the outage and check with Owners before confirming. Staff can keep taking requests, but a receptionist must follow up if ownership changed. If immediate confirmation matters more, ask how old the ownership data may be.</p>
</details>

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">If the clinic accepts a limited delay</summary>
  <p>Let Visits own its booking screen and a local copy of ownership data, as in the <a href="../scs-and-isa/#booking-a-visit-in-the-pet-clinic">SCS example</a>. Test the date rule directly on the Onion domain object. If the clinic allows a day of delay, confirm only while the last verified synchronisation is within that limit. A recent transfer can still go unnoticed. If that risk becomes unacceptable, defer confirmation until Owners responds.</p>
</details>

## Bringing it all together

We started with a receptionist booking a visit for a pet. What appeared to be a simple operation involving a few clicks led us to questions about deployment, communication, business rules, data consistency and testing.

Throughout these chapters, we’ve seen how different architectural decisions influence the way software is developed, operated and changed over time.

The next time you encounter an unfamiliar software system, consider where its responsibilities lie, which parts depend on one another and what would happen if a requirement changed.

Understanding these relationships is a first step towards making informed architectural decisions of your own.

## References

<a id="ref-1"></a>
**[1]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L63-L111" target="_blank" rel="noopener noreferrer">visit form setup and submission</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L39-L45" target="_blank" rel="noopener noreferrer">date and description fields</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/resources/db/h2/data.sql#L18-L37" target="_blank" rel="noopener noreferrer">H2 sample data for owners and pets</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/resources/db/h2/schema.sql#L58-L63" target="_blank" rel="noopener noreferrer">H2 visit table with a nullable date</a>. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-2"></a>
**[2]** Project fork, *Spring PetClinic Visit examples*, commit `8d28f467305d46061274c7817688c0651de54cb3`, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered/VisitService.java#L34-L46" target="_blank" rel="noopener noreferrer">layered service</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L29-L37" target="_blank" rel="noopener noreferrer">Clean and Hexagonal use case</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/application/VisitBookingService.java#L32-L37" target="_blank" rel="noopener noreferrer">Onion booking service</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwner.java#L32-L41" target="_blank" rel="noopener noreferrer">Onion domain rule</a> and <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L143-L147" target="_blank" rel="noopener noreferrer">shared test for a pet belonging to another owner</a>, and <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/BookingRequestTests.java#L55-L92" target="_blank" rel="noopener noreferrer">form submissions and stored dates</a>. Accessed 15 December 2026.

<a id="ref-3"></a>
**[3]** Martin Fowler, "[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)," 26 August 2015. Accessed 18 November 2026.

<a id="ref-4"></a>
**[4]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," 13 August 2012, sections "The Dependency Rule," "Entities" and "Crossing boundaries." Accessed 18 November 2026.

<a id="ref-5"></a>
**[5]** Alistair Cockburn, "[Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/)," 4 September 2005, sections "Intent" and "Motivation." Accessed 18 November 2026.

<a id="ref-6"></a>
**[6]** Jeffrey Palermo, "[The Onion Architecture: Part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/)," 29 July 2008. Accessed 18 November 2026.
