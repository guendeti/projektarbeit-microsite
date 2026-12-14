---
layout: ../../layouts/ChapterLayout.astro
title: 'Architecture comparison'
description: "Compare where Layered, Clean, Hexagonal and Onion put validation and storage in the same PetClinic booking."
---

Suppose a receptionist at the pet clinic tries to book a visit for today. The form should show a date error. Now suppose the clinic adds a file import for future visits. Which code could the import call to apply the same rule? This chapter compares the original [Spring PetClinic](../what-is-software-architecture/#about-the-spring-petclinic-example) with three ways we reorganised that booking operation. All run in one application. The [system architecture comparison](../scs-and-isa/#comparing-the-system-architectures) covers a separate question: which parts could run and be released independently?

## TL;DR

In the original application, the web controller checks the date. <sup><a href="#ref-1">[1]</a></sup> In our layered version, an import could call a service that still uses the existing owner repository. Our Clean and Hexagonal chapters look at the same implementation: the booking use case defines what it needs from storage, and a test can supply that storage in memory. In our Onion version, an owner object can decide whether to accept a visit using the pet IDs it already holds. <sup><a href="#ref-2">[2]</a></sup>

## Following the same booking through the code

Follow the same booking for an existing owner, first in the original application and then in our three variants. The links take you to the corresponding diagrams and code. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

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

The original keeps its [default of tomorrow](https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L47-L52) when the request omits `date`. Submitting an empty `date` field clears that default and saves a visit with no date in H2. All three variants reject both requests. The variants deliberately tighten this validation. The choice of architecture leaves that rule up to the implementation. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

Look at the successful booking in Layered and Clean. Both reach the database, but the layered service names a Spring Data repository, while the Clean adapter names an interface defined in the booking core. The call still reaches storage at runtime. The source dependency across that boundary has changed direction. Clean, Hexagonal and Onion use that idea to keep rules independent of web and database code. Martin draws on both Cockburn and Palermo. <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

These are differences you can observe in our code. For example, a date-only **domain test** in the Onion variant can construct an owner and supply a fixed value for today. Calling the full Onion **service** for the same date still requires an owner lookup. In the layered and Clean variants, a bad date stops the service or interactor before its first lookup. In all three web variants, showing the form again after an error can still read owner and pet details. This is why it matters whether a test starts at the form, the booking operation or the domain object.

The description constraints remain on the form object. A caller that invokes a booking method directly must arrange that validation if it needs the same feedback as the receptionist.

## Where would you change the booking rule?

Suppose the clinic now accepts bookings from the day after tomorrow. In the Clean and Onion variants, which class would you change? Which test would show that tomorrow is rejected and the day after tomorrow is accepted?

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">Compare your answer</summary>
  <ul>
    <li>In Clean and Hexagonal, change the <a href="../clean-architecture/#following-one-booking-through-the-use-case">date check in <code>BookVisitInteractor</code></a>. Use <a href="../hexagonal-architecture/#a-second-driving-adapter-a-test"><code>BookVisitInteractorTests</code></a> as the starting point. Call the booking port with a known owner and pet in the in-memory store. Check that tomorrow raises <code>InvalidVisitDateException</code> and leaves the store unchanged. Check that the day after tomorrow adds the expected visit. This exercises the use case without Spring or JPA.</li>
    <li>In Onion, change the <a href="../onion-architecture/#how-the-domain-decides-whether-to-accept-a-visit">date check in <code>PetOwner</code></a>. Use <a href="../onion-architecture/#testing-the-centre-on-its-own"><code>PetOwnerTests</code></a> as the starting point. Pass a fixed value for <code>today</code> to the domain object. Check that tomorrow is rejected and that the day after tomorrow returns the expected <code>NewVisit</code>. This exercises the rule without a repository.</li>
  </ul>
  <p>These tests cover the rule. If the change also applies to the form, check its suggested date, minimum and error message separately. <code>VisitFormModel</code> sets the minimum for all three variants, so a change for Clean and Onion needs to account for Layered separately.</p>
</details>

[Watch the original booking in Foundations](../../topics/foundations/#booking-recording).

## What the shared tests establish

Now consider a booking for tomorrow where the pet belongs to someone else. In the sample data, pet 2 belongs to owner 2. <sup><a href="#ref-1">[1]</a></sup> The test asks each of our three variants to book that pet for owner 1. <sup><a href="#ref-2">[2]</a></sup>

<p class="code-source"><span><strong>VisitBookingVariantsTests.java</strong><small>Our tests</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L120-L124" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitBookingVariantsTests.java (opens in a new tab)">View on GitHub</a></p>

```java
@ParameterizedTest
@ValueSource(strings = { "layered", "clean", "onion" })
void rejectsPetOfAnotherOwner(String name) {
    assertRejected(name, 1, 2, LocalDate.now().plusDays(1));
}
```

At the linked commit, the <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L87-L92" target="_blank" rel="noopener noreferrer">shared test helper</a> expects a runtime exception and checks that the number of stored visits stays the same. Because the assertion accepts any `RuntimeException`, the exact reason for the rejection remains open. The [controller tests](#trying-the-variants-yourself) separately check what the form shows for today's date.

The local fork strengthens this check. It verifies the expected exception type, then flushes and clears the persistence context before querying the visit rows directly. For a successful booking it checks the stored pet ID, date and description alongside the existing rows. This checks the mapping to H2. The controller tests cover form feedback, while a test using an in-memory `VisitStore` covers the booking rule without exercising JPA. The shared persistence tests run inside test transactions. None of the three booking operations defines a transaction around the whole operation in production. In the Clean and Onion variants, the adapter looks up the owner again when saving. If the clinic needs a guarantee about two people changing the same record at once, that is a storage and transaction decision in its own right.

## How to choose for the pet clinic

- **The clinic adds a file import.** A layered service already offers one place for the form and the import to enforce the date rule. The importer must supply the `Visit` type the service expects. This can be a reasonable cost while both callers use the same data model. <sup><a href="#ref-3">[3]</a></sup>
- **The booking team wants to exercise its whole use case without Spring Data.** The Clean and Hexagonal implementation gives the team a small storage interface it can implement in memory. That buys a specific test: the same operation used by the form can run against known owner and pet data. The team must also maintain the real adapter and test its mapping. <sup><a href="#ref-4">[4]</a></sup> <sup><a href="#ref-5">[5]</a></sup>
- **More decisions depend on the owner and their pets.** The Onion version gives those rules a home in `PetOwner`. Tests can supply exactly the pets and date a rule needs. The cost is building that model from stored records and translating the result back. Clean Architecture also allows rules in domain entities. Either design can use this idea when the rules justify it. <sup><a href="#ref-4">[4]</a></sup> <sup><a href="#ref-6">[6]</a></sup>

## Choosing on both levels

**Can Visits release a change on its own?** In a small clinic where one team releases the whole application, a [modular monolith](../modular-monolith/) keeps one deployment. Inside it, a [layered service](../layered-architecture/) lets the form and an importer share the date check. Changing that rule still means releasing the application together.

**Where would we change and test the rule if Visits released independently?** A dedicated team could deploy [Visits as a service](../microservices/) and keep the rule in `BookVisitInteractor`. The [in-memory adapter](../hexagonal-architecture/#a-second-driven-adapter-memory-instead-of-a-database) lets the team test it without JPA. The team now has to keep its contract with Owners compatible across releases. It could also use that same interactor inside the monolith.

## Trying the variants yourself

Follow the <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/README.md#visit-booking-demo" target="_blank" rel="noopener noreferrer">start instructions in our PetClinic fork</a> to run the application with its default sample data. On `http://localhost:8080`, open one of the following paths to book a visit for Leo, George Franklin's cat. The Clean and Hexagonal chapters use the same route. <sup><a href="#ref-1">[1]</a></sup>

<div class="table-scroll">

| Version | Path for Leo's booking form |
| --- | --- |
| Original | `/owners/1/pets/1/visits/new` |
| Layered | `/layered/owners/1/pets/1/visits/new` |
| Clean and Hexagonal | `/clean/owners/1/pets/1/visits/new` |
| Onion | `/onion/owners/1/pets/1/visits/new` |

</div>

For a visible comparison, enter tomorrow's date and a short description. A successful submission returns to the owner page. To follow a rejected request even when the browser prevents choosing today, run <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/test/java/org/springframework/samples/petclinic/visits/VisitVariantControllersTests.java" target="_blank" rel="noopener noreferrer"><code>VisitVariantControllersTests</code></a>. Its date-error case submits today directly to each variant. The [booking comparison](#following-the-same-booking-through-the-code) shows where each variant rejects the date.

## Design challenge: twelve clinics

The clinic now has twelve locations. The Visits team needs independent releases and frequent changes to booking rules. Staff want to keep working when Owners is offline. They can record a request, but may they **confirm** it using yesterday's ownership data?

Choose a deployment boundary and a place to test the rule without a database. Explain what staff can do during the outage, which drawback you accept and what would change your decision.

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">If the clinic requires a fresh ownership check</summary>
  <p>Deploy Visits separately. Keep the date rule in a Clean use case and test it with an in-memory store. Save a pending request during the outage and check with Owners before confirming. Staff can keep taking requests, but a receptionist must follow up if ownership changed. If immediate confirmation matters more, ask how old the ownership data may be.</p>
</details>

<details class="architecture-detail surface surface-paper">
  <summary class="disclosure-control">If the clinic accepts a limited delay</summary>
  <p>Let Visits own its booking screen and a local copy of ownership data, as in the <a href="../scs-and-isa/#booking-a-visit-in-the-pet-clinic">SCS example</a>. Test the date rule directly on the Onion domain object. If the clinic allows a day of delay, confirm only while the last verified synchronisation is within that limit. A recent transfer can still go unnoticed. If that risk becomes unacceptable, defer confirmation until Owners responds.</p>
</details>

## Architecture ideas through time

<dl class="architecture-timeline">
  <dt><time datetime="1968">1968</time></dt>
  <dd>Edsger W. Dijkstra describes the layered design of the THE multiprogramming system. <sup><a href="#ref-7">[7]</a></sup></dd>
  <dt><time datetime="1972">1972</time></dt>
  <dd>David L. Parnas describes using information hiding to decide where module boundaries belong. <sup><a href="#ref-8">[8]</a></sup></dd>
  <dt><time datetime="1996">1996</time></dt>
  <dd>Robert C. Martin publishes <em>The Dependency Inversion Principle</em>. <sup><a href="#ref-9">[9]</a></sup></dd>
  <dt><time datetime="2005">2005</time></dt>
  <dd>Alistair Cockburn publishes the Hexagonal Architecture article. <sup><a href="#ref-5">[5]</a></sup></dd>
  <dt><time datetime="2008">2008</time></dt>
  <dd>Jeffrey Palermo publishes the first article in his Onion Architecture series. <sup><a href="#ref-6">[6]</a></sup></dd>
  <dt><time datetime="2012">2012</time></dt>
  <dd>Robert C. Martin publishes <em>The Clean Architecture</em>, discussing shared ideas among several approaches. <sup><a href="#ref-4">[4]</a></sup></dd>
</dl>

## References

<a id="ref-1"></a>
**[1]** Spring Projects contributors, *Spring PetClinic*, commit `500158f732419217507c7656904b8e6aa1bcc0d6`, <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L63-L111" target="_blank" rel="noopener noreferrer">visit form setup and submission</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L39-L45" target="_blank" rel="noopener noreferrer">date and description fields</a> <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/resources/db/h2/data.sql#L18-L37" target="_blank" rel="noopener noreferrer">H2 sample data for owners and pets</a> and <a href="https://github.com/guendeti/spring-petclinic/blob/500158f732419217507c7656904b8e6aa1bcc0d6/src/main/resources/db/h2/schema.sql#L58-L63" target="_blank" rel="noopener noreferrer">H2 visit table with a nullable date</a>. Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Project fork, *Spring PetClinic Visit examples*, commit `bdd7783bf9c778882b7ec77e0f0a2f402e20b247`, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/layered/VisitService.java#L34-L46" target="_blank" rel="noopener noreferrer">layered service</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/clean/core/BookVisitInteractor.java#L29-L37" target="_blank" rel="noopener noreferrer">Clean and Hexagonal use case</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/onion/application/VisitBookingService.java#L32-L37" target="_blank" rel="noopener noreferrer">Onion booking service</a>, <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/main/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwner.java#L32-L41" target="_blank" rel="noopener noreferrer">Onion domain rule</a> and <a href="https://github.com/guendeti/spring-petclinic/blob/bdd7783bf9c778882b7ec77e0f0a2f402e20b247/src/test/java/org/springframework/samples/petclinic/visits/VisitBookingVariantsTests.java#L120-L124" target="_blank" rel="noopener noreferrer">shared test for a pet belonging to another owner</a>. Verified in the local checkout.

<a id="ref-3"></a>
**[3]** Martin Fowler, “[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html),” 26 August 2015. Accessed 18 November 2026.

<a id="ref-4"></a>
**[4]** Robert C. Martin, “[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html),” 13 August 2012, sections “The Dependency Rule,” “Entities” and “Crossing boundaries.” Accessed 18 November 2026.

<a id="ref-5"></a>
**[5]** Alistair Cockburn, “[Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/),” 4 September 2005, sections “Intent” and “Motivation.” Accessed 18 November 2026.

<a id="ref-6"></a>
**[6]** Jeffrey Palermo, “[The Onion Architecture: Part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/),” 29 July 2008. Accessed 18 November 2026.

<a id="ref-7"></a>
**[7]** Edsger W. Dijkstra, “[The Structure of the ‘THE’-Multiprogramming System](https://www.cs.utexas.edu/~EWD/transcriptions/EWD01xx/EWD196.html),” *Communications of the ACM* 11(5), 1968, pp. 341–346. Accessed 13 December 2026.

<a id="ref-8"></a>
**[8]** David L. Parnas, “[On the Criteria to Be Used in Decomposing Systems into Modules](https://cse.hkust.edu.hk/~charlesz/comp610/paper/p1053-parnas.pdf),” *Communications of the ACM* 15(12), 1972, pp. 1053–1058. Accessed 13 December 2026.

<a id="ref-9"></a>
**[9]** Robert C. Martin, “[The Dependency Inversion Principle](https://www.cs.utexas.edu/~downing/papers/DIP-1996.pdf),” *The C++ Report*, May 1996. Accessed 13 December 2026.
