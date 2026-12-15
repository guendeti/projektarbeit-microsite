---
layout: ../../layouts/ChapterLayout.astro
title: 'Microservices'
description: "Follow a booking across the proposed services for the Spring PetClinic application and explore what happens when an ownership check fails."
---

Suppose the booking team has finished implementing a new field that allows receptionists to record the expected duration of a visit. Meanwhile, another team is still working on a redesign of the vet directory.

In the original Spring PetClinic application, both features are deployed together. But what if the booking team could release its changes without waiting for the other team to finish?

A **microservices architecture** divides a software system into individual services, each responsible for a particular business capability. These services communicate through defined interfaces and can be developed, deployed and scaled independently. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

Microservices allow teams to release and scale individual services independently. However, operations that previously took place within a single application may now require communication across a network. In our example, the booking service needs to contact another service to verify pet ownership before confirming a visit.

## From packages to services

In a [modular monolith](../modular-monolith/), developers separate responsibilities through module boundaries within a single application. When one module needs information from another, it can usually obtain it through a method call.

With microservices, these boundaries can also separate running processes. A request for information may therefore involve communication over a network.

This changes how the clinic can operate its software. For example, if the vet directory receives significantly more traffic than the booking system, the clinic can run additional instances of the Vets service without having to scale the entire application.

Similarly, teams can release changes at different times, provided that their services remain compatible with the applications and services that depend on them. <sup><a href="#ref-1">[1]</a></sup>

## Defining service boundaries

One of the most important decisions when designing a microservices architecture is determining where one service ends and another begins.

A useful starting point is to look at the business activities the software supports. In a veterinary clinic, managing owner records, booking visits and maintaining a directory of vets are distinct activities that may evolve at different rates. <sup><a href="#ref-1">[1]</a></sup>

In the original Spring PetClinic application, owners, pets and visits are grouped within the same package. <sup><a href="#ref-2">[2]</a></sup> For our proposed microservices design, we’ll assume that a dedicated team is responsible for visit bookings and regularly changes both the booking form and the rules behind it.

Based on these responsibilities, we could divide the application into the following three services.

<div class="table-scroll">

| In our proposed design | What the team looks after |
| --- | --- |
| Owners | Owner and pet records, including which pets belong to each owner, and the pages that show them |
| Visits | The booking form, visit records and the visit history shown on the owner page |
| Vets | Vet profiles, their specialties and the directory where receptionists look them up |

</div>

### Business capabilities and domain-driven design

Notice that the proposed services are organised around business activities. Looking up a vet and recording a visit serve different purposes, even though both features might display the same vet’s name.

A similar idea appears in **domain-driven design (DDD)**. A **bounded context** defines the scope within which a particular model and its terminology have a consistent meaning. <sup><a href="#ref-1">[1]</a></sup>

For example, the Owners service needs detailed information about an owner, including contact details and registered pets. The Visits service may only need to know whether a particular pet belongs to that owner.

Recognising these different needs can help developers identify suitable service boundaries.

### Who is responsible for the user interface?

So far, we’ve considered how to separate the backend services. But what happens if a single frontend team is responsible for releasing every page of the application?

The Visits team might be able to add support for the expected visit duration to its API today, while receptionists still have to wait for the next frontend release before they can enter it.

In our proposed design, each team is therefore responsible for its own user interface, business logic and data. This allows the Visits team to update the booking form and the underlying service together.

### Who owns the data?

Each service is responsible for managing its own data and controlling how other services access it. The services could use separate databases or maintain private schemas on a shared database server. <sup><a href="#ref-1">[1]</a></sup>

In either case, the Visits service obtains information about a pet through the interface provided by the Owners service. This allows the Owners team to change its internal database structure without requiring the Visits team to update its database queries.

### The role of an API gateway

With several services running independently, how does the browser know where to send a request?

In our proposed design, we introduce an **API gateway**. It provides a single entry point for the browser and forwards incoming requests to the appropriate service. For example, requests under `/visits` are forwarded to the Visits service. <sup><a href="#ref-3">[3]</a></sup>

Follow the arrows in the diagram below. Looking up a vet requires a request from the gateway to the Vets service. Booking a visit involves an additional request from the Visits service to the Owners service.

<ol class="compact-booking-path">
  <li>The browser sends the booking through the gateway to Visits.</li>
  <li>Visits waits for Owners to verify the owner and pet.</li>
  <li>After a match, Visits saves the booking in its own database.</li>
</ol>

<figure class="architecture-figure">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Microservices diagram">
<img src="../../diagrams/microservices-structure.svg" width="1000" height="560" alt="An API gateway routes browser requests to Owners, Visits and Vets. Each team owns its pages, service and data. Visits owns the booking rules and calls Owners to check pet ownership." />
</div>
<figcaption>Proposed design for Spring PetClinic. Each dashed frame shows what one team owns. Arrows show requests and database access at runtime. We chose the service boundaries for this example. The gateway routes the requests. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup> <a href="../../diagrams/microservices-structure.svg">Open the full diagram</a>.</figcaption>
</figure>

## Booking a visit across a service boundary

Before a visit can be booked, the application needs to verify that the selected pet belongs to the selected owner.

In the original Spring PetClinic application, this is relatively straightforward. The controller retrieves the owner record and searches for the selected pet among that owner’s pets. Simply checking whether the pet exists somewhere in the database would not establish that relationship. <sup><a href="#ref-2">[2]</a></sup>

<p class="code-source"><span><strong>VisitController.java</strong><small>Original Spring PetClinic · Lines 70–74</small></span><a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L70-L74" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitController.java lines 70 to 74 (opens in a new tab)">View on GitHub</a></p>

```java
Pet pet = owner.getPet(petId);
if (pet == null) {
    throw new IllegalArgumentException(
            "Pet with id " + petId + " not found for owner with id " + ownerId + ".");
}
```

In our proposed microservices architecture, the booking service needs to answer exactly the same question. However, the information required to answer it now belongs to another service.

Suppose the receptionist submits a valid booking for a pet with the ID 7 and an owner with the ID 42. To verify the relationship, the Visits service sends an HTTP request to the Owners service using `GET /owners/42/pets/7`.

The Visits service then waits for a response before proceeding with the booking. This is known as a **synchronous call**.

<figure class="chapter-fun-fact" aria-label="A fictional conversation about an Owners timeout">
  <img src="../../clinic/leo.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <figcaption class="chapter-speech-bubble surface surface-paper">
    <p><strong>Leo asks</strong><br />“Everything on my booking form is correct. So why might the clinic still be unable to confirm my appointment?”</p>
  </figcaption>
</figure>

<section class="interaction booking-scenario surface" data-booking-scenario="microservices" data-scenario-fallback="ownership-lookup-results" aria-labelledby="ownership-lookup-title" hidden>
  <h3 id="ownership-lookup-title">What happens when Visits checks ownership?</h3>
  <p>What happens if the Owners service confirms the relationship, reports that the pet does not belong to the owner or fails to respond altogether?</p>
  <p>Try the three scenarios below and observe how the outcome of the ownership check affects the booking.</p>
  <p class="simulation-note">This example runs in your browser. It saves no visits.</p>
  <div class="interaction-controls" role="group" aria-label="Result of the Owners lookup">
    <button type="button" class="choice-control" data-scenario="found" aria-pressed="true">200 OK</button>
    <button type="button" class="choice-control" data-scenario="notFound" aria-pressed="false">404 Not Found</button>
    <button type="button" class="choice-control" data-scenario="timeout" aria-pressed="false">Timeout</button>
  </div>
  <div class="interaction-result" role="status" aria-atomic="true">
    <ol class="booking-scenario-track" aria-label="Booking request path">
      <li class="surface"><strong>Visits</strong><span>Asks Owners about pet 7 and owner 42.</span></li>
      <li class="surface"><strong>Owners</strong><span data-field="lookup"></span></li>
      <li class="surface"><strong data-field="outcome"></strong><span data-field="message"></span></li>
    </ol>
  </div>
</section>
<script type="module" src="../../interactions/booking-scenarios.js"></script>

<div id="ownership-lookup-results">

<div class="table-scroll">

| Result of the lookup | What the receptionist sees |
| --- | --- |
| Owners returns `200 OK` for the owner and pet together. | Visits saves the visit with the owner and pet IDs, then confirms the booking. |
| Owners returns `404 Not Found` for that combination. | Visits asks the receptionist to check the owner and pet. No visit is saved. |
| Owners fails to respond before the timeout. | Visits stops before it saves the visit and asks the receptionist to try again later. |

</div>

</div>

There is one important limitation to this approach. A successful response only confirms that the pet belongs to the selected owner **at the time of the check**.

What if the pet is transferred to another owner immediately after the check, but before the visit is saved?

Since the ownership check and the booking are performed by separate services, another operation could change the ownership record between these two steps. If the clinic requires a guarantee that both operations use the same ownership information, the developers may need to reconsider how the responsibilities are divided between the services. <sup><a href="#ref-1">[1]</a></sup>

### How should the application handle an unavailable service?

The clinic also needs to decide how dependent the booking process should be on the availability of the Owners service. The following table compares three possible approaches and the consequences of each.

<div class="table-scroll">

| Booking design | What happens when Owners is down? | What the clinic must decide |
| --- | --- | --- |
| Ask Owners during booking, as in our example | Booking waits for the check and stops if it times out. | How long should the receptionist wait? |
| Keep a local copy of the ownership data in Visits | Visits can check its copy, but a recent transfer may be missing. | Is it acceptable to book using older information? |
| Accept the request and check later | Visits records a pending request. Confirmation comes after the check succeeds. | How will the receptionist learn that a request was declined? |

</div>

We’ll explore the second approach in more detail in the chapter on Self-contained Systems. In that design, the Owners system publishes changes to its records, and the Visits system updates its local copy as those changes arrive.

For a short period, the two systems may therefore hold different information. If no further changes occur and all outstanding updates are applied successfully, their records eventually agree. This behaviour is known as **eventual consistency**. <sup><a href="#ref-1">[1]</a></sup>

Keeping an owner ID on a historical visit serves a different purpose. It records which owner the visit was originally booked for.

<aside class="chapter-fun-fact" aria-labelledby="breaking-things-on-purpose">
  <img src="../../clinic/dog.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="breaking-things-on-purpose">Breaking things on purpose</strong><br />
    If one copy of a service suddenly stops running, can the others keep serving users? To find out, Netflix developed Chaos Monkey, a tool that deliberately shuts down running instances. <sup><a href="#ref-4">[4]</a></sup> In our clinic, we could also check what happens if Owners fails to respond in time. The visit should remain unconfirmed.</p>
  </div>
</aside>

## Combining data through an API gateway

So far, we’ve looked at what happens when a receptionist books a visit. But the separation of services also affects operations that simply retrieve information.

Consider a receptionist opening an owner’s page to check when a pet last visited the clinic. The owner and pet records belong to the Owners service, while the visit history belongs to the Visits service. How can the application bring this information together on a single page?

In our proposed design, the browser makes two separate requests through the gateway. It first retrieves the owner and pet records and then requests the visit history.

This allows the application to display the owner’s details even when the Visits service is temporarily unavailable. In that situation, however, the page should clearly indicate that the visit history could not be loaded. Displaying an empty list might incorrectly suggest that the pet has never visited the clinic.

### Gateway aggregation in the Spring PetClinic Microservices project

An alternative approach can be found in the **Spring PetClinic Microservices community project**. This is a separate implementation of the Spring PetClinic application that demonstrates how multiple services can work together.

In this version, the browser sends a single request to the gateway. In <a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L65" target="_blank" rel="noopener noreferrer"><code>getOwnerDetails</code></a>, the gateway retrieves the owner and pet records, requests the corresponding visit history and combines the results before returning them to the browser. <sup><a href="#ref-5">[5]</a></sup>

This technique is known as **gateway aggregation**. <sup><a href="#ref-3">[3]</a></sup>

<figure class="route-pair">
  <div class="surface surface-accent"><strong>Our proposed design</strong><span>Browser → Gateway → Owners</span><span>Browser → Gateway → Visits</span><small>Two browser requests. The page can show the owner before the history arrives.</small></div>
  <div class="surface surface-paper"><strong>Community version</strong><span>Browser → Gateway → Customers</span><span>Gateway → Visits with pet IDs</span><small>One browser request. The gateway joins the results and returns the overview.</small></div>
  <figcaption>Both paths read an owner’s history. Neither books a visit. The community project calls its owner service Customers.</figcaption>
</figure>

Reducing the number of browser requests also means that the gateway needs to handle situations in which only some of the requested information is available.

The following code shows how the community implementation combines the results. Start with the `getOwner()` call. Once the owner record is available, `flatMap` passes it to the next step, which requests the visits associated with the owner’s pets. The final `map` operation attaches those visits to the owner record.

<p class="code-source"><span><strong>ApiGatewayController.java</strong><small>Community version · Lines 54–64</small></span><a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L64" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: ApiGatewayController.java lines 54 to 64 (opens in a new tab)">View on GitHub</a></p>

```java
@GetMapping(value = "owners/{ownerId}")
public Mono<OwnerDetails> getOwnerDetails(final @PathVariable int ownerId) {
    return customersServiceClient.getOwner(ownerId)
        .flatMap(owner ->
            visitsServiceClient.getVisitsForPets(owner.getPetIds())
                .transform(it -> {
                    ReactiveCircuitBreaker cb = cbFactory.create("getOwnerDetails");
                    return cb.run(it, throwable -> emptyVisitsForPets());
                })
                .map(addVisitsToOwner(owner))
        );
```

Pay particular attention to the `emptyVisitsForPets()` method. If retrieving the visits fails, the gateway falls back to an empty list. Consequently, the response may look identical to the response for a pet that has never visited the clinic. <sup><a href="#ref-5">[5]</a></sup>

To distinguish between these situations, the application would need an indication that the visit history could not be retrieved.

This example demonstrates how the community project retrieves information for the owner’s page. The booking simulation earlier in this chapter explores a separate design decision. When verifying ownership before saving a visit, an empty response cannot establish whether the pet belongs to the selected owner.

## When are microservices a good choice?

For a small veterinary clinic with a single development team, the benefits of independent deployments may be limited. The team would now have to deploy, monitor and maintain several services and a gateway. Operations that previously involved a method call could also fail because of a network problem. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-6">[6]</a></sup>

As the organisation grows, however, the situation may change. If the booking team regularly has to wait for unrelated releases or if the vet directory requires significantly more computing resources than the rest of the application, separating these features may become worthwhile.

The booking example also illustrates why service boundaries need to be chosen carefully. If every booking requires an immediate ownership check, separating the two responsibilities introduces a network dependency into every booking.

In the next chapter, we’ll explore how [Self-contained Systems](../scs-and-isa/) can reduce this dependency by allowing the booking system to work with its own local copy of the information it needs.

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," martinfowler.com, 25 March 2014, sections "Componentization via Services," "Organized around Business Capabilities," "Products not Projects," "Decentralized Governance," "Decentralized Data Management," "Infrastructure Automation" and "Design for failure." Accessed 17 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, repository `spring-projects/spring-petclinic`, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic" target="_blank" rel="noopener noreferrer">source folder</a> with the packages `owner` and `vet`. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-3"></a>
**[3]** Chris Richardson, "[Pattern: API Gateway](https://microservices.io/patterns/apigateway.html)," microservices.io, sections "Solution" and "Resulting context." Accessed 17 November 2026.

<a id="ref-4"></a>
**[4]** Netflix, "[Termination behavior](https://netflix.github.io/chaosmonkey/Termination-behavior/)," *Chaos Monkey documentation*. Accessed 15 December 2026.

<a id="ref-5"></a>
**[5]** Spring PetClinic Microservices contributors, *Spring PetClinic Microservices*, commit `e8b747ab522721076cacb5cf688eb8a54ba8c5c9`, <a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L65" target="_blank" rel="noopener noreferrer"><code>ApiGatewayController.getOwnerDetails</code></a> for the aggregated owner response. Accessed 18 November 2026. ApiGatewayController.java, copyright 2002–2021 the original author or authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-6"></a>
**[6]** Martin Fowler, "[Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)," martinfowler.com, 3 June 2015. Accessed 17 November 2026.
