---
layout: ../../layouts/ChapterLayout.astro
title: 'Microservices'
description: "Follow a booking across the proposed services for the Spring PetClinic application and explore what happens when an ownership check fails."
---

Staying with our earlier example of recording the expected duration of a visit, let’s suppose that the booking team has finished implementing the new field, while another team is still working on a redesign of the vet directory.

In the original Spring PetClinic application, both features would have to be deployed together. But what if the booking team could release its changes without having to wait for the other team to finish?

With a **microservices architecture**, the functionality of a software system is divided into independently deployable services. Each service is responsible for a particular business capability and communicates with other services through defined interfaces. This allows teams to develop, deploy and scale their services independently. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

A microservices architecture allows individual services to be deployed and scaled independently. However, operations that previously took place within a single application may now require communication over a network. In our pet clinic example, the Visits service contacts the Owners service to verify that a pet belongs to the selected owner before confirming a visit.

## From packages to services

In the [previous chapter](../modular-monolith/), we saw how the reminder module could request a phone number from the owner module through an ordinary Java method call. This was possible because both modules were part of the same application.

In a microservices architecture, the services run in separate processes. When one service needs information from another, it may therefore need to send a request over the network rather than simply call a method.

Separating the services would also allow the teams to scale individual parts of the system independently. If, for example, the vet directory receives significantly more requests than usual, the team responsible for the Vets service could run additional instances of it without having to scale the rest of the system.

Similarly, the development teams can release changes to their services independently, provided that the interfaces remain compatible with the applications and services that depend on them. <sup><a href="#ref-1">[1]</a></sup>

## Defining service boundaries

Now that we know why it can be useful to divide a software system into individual services, how do we decide which functionality belongs in which service?

A useful starting point is to look at the different business activities the software supports. Managing owner records, booking visits and maintaining a directory of vets are all part of the clinic’s daily operations. However, each activity has its own requirements, and the corresponding parts of the software may need to evolve independently. <sup><a href="#ref-1">[1]</a></sup>

In the original Spring PetClinic application, the code responsible for managing owners, pets and visits is grouped within the same package, `owner`. <sup><a href="#ref-2">[2]</a></sup> However, managing owner and pet records is a separate business activity from booking visits. This means that when designing our microservices architecture, we could separate these responsibilities rather than simply following the existing package structure.

Based on these three business activities, we could divide the original application into the three services in <a href="#service-responsibilities" data-caption-ref>the responsibilities table</a>.

<div class="table-scroll">

<table id="service-responsibilities">
  <caption><span>Responsibilities of the three teams in our proposed microservices architecture.</span></caption>
  <thead>
    <tr>
      <th scope="col">Service</th>
      <th scope="col">Responsibilities</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Owners</th>
      <td>Owner and pet records, including which pets belong to each owner, and the pages that display them</td>
    </tr>
    <tr>
      <th scope="row">Visits</th>
      <td>The booking form, booking rules, visit records and the visit history shown on the owner’s page</td>
    </tr>
    <tr>
      <th scope="row">Vets</th>
      <td>Vet profiles, their specialities and the directory where receptionists look them up</td>
    </tr>
  </tbody>
</table>

</div>

### Business capabilities and domain-driven design

Notice that we have divided the functionality according to the different business activities of the pet clinic rather than according to technical responsibilities such as displaying information or accessing a database.

This approach draws on ideas from **domain-driven design (DDD)**. Here, a **bounded context** defines a boundary within which a particular model applies and its concepts and terms have a consistent meaning. <sup><a href="#ref-1">[1]</a></sup>

Consider how the Owners and Visits services use information about pets and their owners. The Owners service needs to manage contact details, registered pets and changes in pet ownership. When checking ownership, however, the Visits service only needs to know whether the selected pet belongs to the selected owner.

Although both services deal with owners and pets, they use this information for different purposes. Each service can therefore have its own model, representing owners and pets in a way that suits its responsibilities. In this context, the model describes how business concepts, their relationships and the associated business rules are represented in the software. This illustrates how bounded contexts can help developers define service boundaries. <sup><a href="#ref-1">[1]</a></sup>

### Who is responsible for the user interface?

What if a single frontend team were responsible for developing and releasing all the pages used by the receptionists?

Let’s return to our example of recording the expected duration of a visit. Even if the Visits team has already updated its service to support this feature, the receptionists cannot use it until the frontend team has also updated the booking form.

In our proposed design, each team is therefore responsible for the frontend, business logic and data associated with its service. The Visits team can update both the booking form and the underlying booking logic without having to coordinate with a separate frontend team. <sup><a href="#ref-1">[1]</a></sup>

This is a design choice we've made for the pet clinic. A microservice could also provide its functionality through an API used by a separately developed frontend.

### Who owns the data?

Another important question is how the services should access the clinic’s records. Should the Visits service, for example, be able to retrieve owner records directly from the database managed by the Owners service?

Ideally, each service should be responsible for managing its own data and controlling how other services access it. The services could use separate databases or maintain private schemas on a shared database server. <sup><a href="#ref-1">[1]</a></sup>

In either case, the Visits service obtains information about pets through the interface provided by the Owners service rather than accessing its data directly. This means that the Owners team can change how the data is stored without requiring the Visits team to modify its code, as long as the interface stays compatible.

### The role of an API gateway

With several services running independently, how does the browser know which service to send a request to?

One way to solve this problem is through an **API gateway**. It provides a single entry point for the browser and forwards incoming requests to the appropriate service. For example, requests with a URL path starting with `/visits` are forwarded to the Visits service. <sup><a href="#ref-3">[3]</a></sup>

In <a href="#proposed-microservices" data-caption-ref>the proposed architecture diagram</a>, you can see how the browser communicates with the three services through the API gateway. When a receptionist looks up a vet, the gateway forwards the request to the Vets service. On the other hand, booking a visit involves an additional request from the Visits service to the Owners service.

<ol class="compact-booking-path">
  <li>The browser sends the booking through the gateway to Visits.</li>
  <li>Visits waits for Owners to verify the owner and pet.</li>
  <li>After a match, Visits saves the booking in its own database.</li>
</ol>

<figure class="architecture-figure" id="proposed-microservices">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Microservices diagram">
<img src="../../diagrams/microservices-structure.svg" width="1000" height="560" alt="An API gateway routes browser requests to Owners, Visits and Vets. Each team owns its pages, service and data. Visits owns the booking rules and calls Owners to check pet ownership." />
</div>
<figcaption>Proposed microservices architecture for the Spring PetClinic application. The dashed outlines indicate the responsibilities of each team. The highlighted arrows show the requests and database access involved in a successful booking. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup> <a href="../../diagrams/microservices-structure.svg">Open the full diagram</a>.</figcaption>
</figure>

## Booking a visit across a service boundary

In the original Spring PetClinic application, `VisitController` retrieves the owner record and looks for the selected pet among that owner’s pets before saving the visit. <sup><a href="#ref-2">[2]</a></sup>

### Booking a visit in the community project

How does the **Spring PetClinic Microservices community project** handle the same booking? In this implementation, the Customers service manages owner and pet records, while the Visits service stores the visits. Take a look at which of the two IDs in the booking URL the `create()` method actually uses. <sup><a href="#ref-5">[5]</a></sup>

<p class="code-source"><span><strong>VisitResource.java</strong><small>Community implementation · Lines 56–65</small></span><a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-visits-service/src/main/java/org/springframework/samples/petclinic/visits/web/VisitResource.java#L56-L65" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitResource.java lines 56 to 65 (opens in a new tab)">View on GitHub</a></p>

```java
@PostMapping("owners/*/pets/{petId}/visits")
@ResponseStatus(HttpStatus.CREATED)
public Visit create(
    @Valid @RequestBody Visit visit,
    @PathVariable("petId") @Min(1) int petId) {

    visit.setPetId(petId);
    log.info("Saving visit {}", visit);
    return visitRepository.save(visit);
}
```

The `*` in the URL pattern matches the owner ID, but the method only uses the pet ID. It uses this ID to associate the visit with the selected pet and then saves the visit in the Visits service’s database. Unlike in the original Spring PetClinic application, the method does not check whether the selected pet actually belongs to the specified owner. <sup><a href="#ref-5">[5]</a></sup>

### Booking a visit in our proposed design

In the original Spring PetClinic application, the controller retrieves the owner and looks for the selected pet among that owner's pets. In <a href="#proposed-microservices" data-caption-ref>our proposed microservices architecture</a>, however, the Visits service no longer has direct access to these records.

How can it still check whether the selected pet belongs to the specified owner?

Suppose a receptionist wants to book a visit for a pet with the ID `7` and selects the owner with the ID `42`. The Visits service sends an HTTP request to the Owners service using `GET /owners/42/pets/7`.

The Owners service can now perform the lookup using its own records and return the result to the Visits service.

Since the Visits service has to wait for a response before continuing with the booking, we call this a **synchronous call**. If the Owners service does not respond within a specified time, the ownership check cannot be completed and the visit cannot be confirmed.

<figure class="chapter-fun-fact" aria-label="A fictional conversation about an Owners timeout">
  <img src="../../clinic/leo.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <figcaption class="chapter-speech-bubble surface surface-paper">
    <p><strong>Leo asks</strong><br />“Everything on my booking form is correct. So why might the clinic still be unable to confirm my appointment?”</p>
  </figcaption>
</figure>

<section class="interaction booking-scenario surface" data-booking-scenario="microservices" data-scenario-fallback="ownership-lookup-results" aria-labelledby="ownership-lookup-title" hidden>
  <h3 id="ownership-lookup-title">What happens when Visits checks ownership?</h3>
  <p>Try the three scenarios below to see how different responses from the Owners service affect the booking process.</p>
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

<table id="ownership-check-outcomes">
  <caption><span>How Visits handles the different results of the ownership check.</span></caption>
  <thead>
    <tr>
      <th scope="col">Result of the lookup</th>
      <th scope="col">How Visits handles the result</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Owners returns <code>200 OK</code> for the owner and pet together.</th>
      <td>Visits saves the visit with the owner and pet IDs, then confirms the booking.</td>
    </tr>
    <tr>
      <th scope="row">Owners returns <code>404 Not Found</code> for that combination.</th>
      <td>Visits asks the receptionist to check the owner and pet. No visit is saved.</td>
    </tr>
    <tr>
      <th scope="row">Owners fails to respond before the timeout.</th>
      <td>Visits stops before it saves the visit and asks the receptionist to try again later.</td>
    </tr>
  </tbody>
</table>

</div>

</div>

Both a `404 Not Found` response and a timeout prevent the booking, but for different reasons. In the first case, the receptionist should check whether the correct owner and pet were selected. In the second case, the booking details might be correct, but the Owners service could not respond in time.

There is another potential problem with this approach. Suppose a pet is transferred to a new owner immediately after the Visits service has checked its ownership and just before it saves the visit. The booking could then be incorrectly recorded under the previous owner.

If the clinic needs to prevent such situations, we may need to reconsider how these responsibilities are divided between the two services. <sup><a href="#ref-1">[1]</a></sup>

### How should the application handle an unavailable service?

In our example, the receptionist cannot book a visit while the Owners service is unavailable. But does the Visits service actually need to contact the Owners service every time a visit is booked?

<a href="#ownership-check-options" data-caption-ref>The table of booking options</a> compares three ways of handling the ownership check and shows what each would mean for the clinic.

<div class="table-scroll">

<table id="ownership-check-options">
  <caption><span>Options for booking when Owners is unavailable.</span></caption>
  <thead>
    <tr>
      <th scope="col">Booking design</th>
      <th scope="col">What happens when Owners is unavailable?</th>
      <th scope="col">What the clinic needs to decide</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Ask Owners during booking, as in our proposed design</th>
      <td>Visits waits for a response and stops the booking if the request times out.</td>
      <td>How long should the receptionist wait?</td>
    </tr>
    <tr>
      <th scope="row">Keep a local copy of the ownership information in Visits</th>
      <td>Visits can check its local records, although recent ownership changes may not yet be reflected in them.</td>
      <td>Is it acceptable to book visits using potentially outdated information?</td>
    </tr>
    <tr>
      <th scope="row">Accept the booking request and check ownership later</th>
      <td>Visits records a pending booking request and confirms the visit once ownership has been verified.</td>
      <td>How should the receptionist be informed if the booking request is rejected?</td>
    </tr>
  </tbody>
</table>

</div>

Let’s take a closer look at the second option. By keeping a local copy of the ownership information, the Visits service could perform the ownership check without having to contact the Owners service during each booking.

But how would the Visits service know if Leo the cat were transferred to a new owner?

The Owners service could notify the Visits service whenever pet ownership changes, allowing it to update its local records. However, the Visits service would still assume that Leo belongs to his previous owner until the update arrives and is processed.

If no further changes occur and all outstanding updates are applied successfully, both services will eventually have the same ownership information. This is known as **eventual consistency**. <sup><a href="#ref-1">[1]</a></sup>

<aside class="chapter-fun-fact" aria-labelledby="breaking-things-on-purpose">
  <img src="../../clinic/dog.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="breaking-things-on-purpose">Breaking things on purpose</strong><br />
    If one copy of a service suddenly stops running, can the others keep serving users? To find out, Netflix developed Chaos Monkey, a tool that deliberately shuts down running instances. <sup><a href="#ref-4">[4]</a></sup> In our clinic, we could also check what happens if the Owners service fails to respond in time. The visit should remain unconfirmed.</p>
  </div>
</aside>

## Combining data through an API gateway

So far, we’ve looked at how the Visits service obtains the information it needs to book a visit. But what if the receptionist simply wants to see when Leo last visited the clinic?

In the original Spring PetClinic application, the receptionist can find this information on the owner’s page.

In our proposed design, the owner and pet records are managed by the Owners service, while the visit history is managed by the Visits service. How can we display information from both services on the same page?

The browser sends two separate requests through the API gateway. It first retrieves the owner and pet records from the Owners service and then uses the pet IDs to request the corresponding visit history from the Visits service.

This allows us to display the owner’s details even if the Visits service is temporarily unavailable. In that situation, however, the page should inform the receptionist that the visit history could not be loaded. Simply displaying an empty list might give the impression that the pet has never visited the clinic.

### Gateway aggregation in the Spring PetClinic Microservices project

But does the browser actually need to send two separate requests to display the owner’s page?

Let’s return to the Spring PetClinic Microservices community project. In this implementation, the browser sends a single request to the API gateway when the receptionist opens the owner’s page.

The gateway first retrieves the owner and pet records from the Customers service. It then uses the pet IDs to request the corresponding visit history from the Visits service. Once the gateway has obtained both sets of information, it combines them into a single response and sends it back to the browser.

This approach is known as **gateway aggregation**. <a href="#gateway-request-paths" data-caption-ref>The request-path comparison</a> illustrates the difference between the two approaches. <sup><a href="#ref-3">[3]</a></sup>

<figure class="route-pair" id="gateway-request-paths">
  <div class="surface surface-accent"><strong>Our proposed design</strong><span>Browser → Gateway → Owners</span><span>Browser → Gateway → Visits</span><small>Two browser requests. The page can show the owner before the history arrives.</small></div>
  <div class="surface surface-paper"><strong>Community implementation</strong><span>Browser → Gateway → Customers</span><span>Gateway → Visits with pet IDs</span><small>One browser request. The gateway joins the results and returns the overview.</small></div>
  <figcaption>In our proposed design, the browser sends separate requests to retrieve the owner’s details and the visit history. In the community project, the gateway retrieves and combines this information on behalf of the browser.</figcaption>
</figure>

What happens if the gateway successfully retrieves the owner and pet records but the Visits service is temporarily unavailable?

As you read through the <a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L66" target="_blank" rel="noopener noreferrer"><code>getOwnerDetails()</code></a> method below, try to identify what the gateway does when this happens. <sup><a href="#ref-5">[5]</a></sup>

<p class="code-source"><span><strong>ApiGatewayController.java</strong><small>Community implementation · Lines 54–66</small></span><a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L66" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: ApiGatewayController.java lines 54 to 66 (opens in a new tab)">View on GitHub</a></p>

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

}
```

Notice the call to `emptyVisitsForPets()` inside `cb.run()`. If the request to the Visits service fails, the gateway treats the visit history as empty and still returns the owner and pet records. <sup><a href="#ref-5">[5]</a></sup>

While this allows the receptionist to access the owner’s details, it introduces the problem of confusing an unavailable visit history with an empty one. Even if Leo has visited the clinic several times, the receptionist might get the impression that he has never been there.

To avoid this, the gateway could include additional information in its response indicating that the visit history could not be retrieved. The page could then display a corresponding message to the receptionist.

Let’s compare this situation with the ownership check in our proposed booking process. When viewing an owner’s page, the receptionist can still access useful information, such as the owner’s contact details, even if the visit history is unavailable. When booking a visit, however, the ownership information is essential. Without it, the Visits service cannot determine whether the booking is valid and must therefore stop the booking process.

Whether an operation should continue when another service is unavailable depends on how important the missing information is to the task being performed.

## When are microservices a good choice?

For a small pet clinic with a single development team, the benefits of independent deployments may be limited. The team would now have to deploy, monitor and maintain several services and a gateway. Operations that previously involved a method call could also fail because of network problems. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-6">[6]</a></sup>

As the organisation grows, however, the situation may change. If the booking team regularly has to wait for unrelated releases or if the vet directory requires significantly more computing resources than the rest of the application, separating these features may become worthwhile.

As we’ve seen throughout this chapter, being able to deploy services independently does not necessarily mean that they can operate independently of one another.

In the next chapter, we’ll explore how [Self-contained Systems](../scs-and-isa/) can reduce these dependencies and what trade-offs this introduces.

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," 25 March 2014, sections "Componentization via Services," "Organized around Business Capabilities," "Products not Projects," "Decentralized Governance," "Decentralized Data Management," "Infrastructure Automation" and "Design for failure." Accessed 17 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic" target="_blank" rel="noopener noreferrer">source folder</a> with the packages `owner` and `vet`. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-3"></a>
**[3]** Chris Richardson, "[Pattern: API Gateway](https://microservices.io/patterns/apigateway.html)," microservices.io, sections "Solution" and "Resulting context." Accessed 17 November 2026.

<a id="ref-4"></a>
**[4]** Netflix, "[Termination behavior](https://netflix.github.io/chaosmonkey/Termination-behavior/)," *Chaos Monkey documentation*. Accessed 15 December 2026.

<a id="ref-5"></a>
**[5]** Spring PetClinic Microservices contributors, *Spring PetClinic Microservices*, commit `e8b747ab522721076cacb5cf688eb8a54ba8c5c9`, <a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-api-gateway/src/main/java/org/springframework/samples/petclinic/api/boundary/web/ApiGatewayController.java#L54-L66" target="_blank" rel="noopener noreferrer"><code>ApiGatewayController.getOwnerDetails</code></a> for the aggregated owner response. Accessed 18 November 2026. <a href="https://github.com/spring-petclinic/spring-petclinic-microservices/blob/e8b747ab522721076cacb5cf688eb8a54ba8c5c9/spring-petclinic-visits-service/src/main/java/org/springframework/samples/petclinic/visits/web/VisitResource.java#L56-L65" target="_blank" rel="noopener noreferrer"><code>VisitResource.create</code></a> for visit booking. Accessed 18 December 2026. ApiGatewayController.java and VisitResource.java, copyright 2002–2021 the original author or authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-6"></a>
**[6]** Martin Fowler, "[Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)," 3 June 2015. Accessed 17 November 2026.
