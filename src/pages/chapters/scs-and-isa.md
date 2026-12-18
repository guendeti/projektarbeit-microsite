---
layout: ../../layouts/ChapterLayout.astro
title: 'Self-contained Systems'
description: "Explore a proposed design for the Spring PetClinic application and see how delayed ownership updates affect bookings."
---

Leo the cat is unwell, so his owner takes him to the veterinary clinic. As the receptionist tries to book a visit, the system responsible for managing owner records suddenly becomes unavailable.

Does this mean the receptionist can no longer book the visit?

In the [microservices architecture](../microservices/) we proposed in the previous chapter, the Visits service has to wait for the Owners service to confirm that the selected pet belongs to the specified owner. But what if the Visits service already had the information it needed to perform this check?

This is one of the ideas behind a **self-contained system (SCS)**. A self-contained system provides its own user interface, business logic and data, allowing it to perform its primary tasks as independently as possible from other systems. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

A self-contained system is designed to handle its primary business tasks independently. In our proposed design, the Visits system maintains a local copy of the ownership information it needs to confirm bookings. This allows receptionists to continue booking visits for pets already known to the Visits system, even if the Owners system is unavailable. However, if a pet has recently been transferred to a new owner, the Visits system might still have the previous owner’s information.

## What makes a system self-contained?

Let’s return to our example of recording the expected duration of a visit. To implement this feature, we would need to update the booking form, introduce a rule that validates the duration and extend the visit record to include this additional information.

In a self-contained system, all three parts belong to the same system and are managed by the same team. Together, they form what is often referred to as a **vertical slice**, covering a particular business area from the user interface through the business logic to the storage of data. <sup><a href="#ref-1">[1]</a></sup>

Since the Visits team is responsible for the booking form, the booking rules and the visit records, it can implement and release the change independently.

What if the clinic also wanted to allow pet owners to book visits through a mobile app? The Visits system could provide an API through which the app submits booking requests. The same booking rules would then apply whether a pet owner uses the app or a receptionist fills in the web form. <sup><a href="#ref-1">[1]</a></sup>

Similarly, if a receptionist wanted to book a visit directly from an owner’s page, would the Owners team also need to implement the booking rules?

No, the Owners system could simply provide a link to the booking form. If the clinic subsequently changed its booking rules, we would only need to modify the Visits system. <sup><a href="#ref-1">[1]</a></sup>

Note that this doesn’t mean that self-contained systems should not share anything. Technical libraries, such as database drivers, can still be shared. Two systems might even use separate schemas on the same database server to reduce operating costs. However, this introduces a shared point of failure, reducing the operational independence of the two systems. <sup><a href="#ref-1">[1]</a></sup>

## How do self-contained systems differ from microservices?

In our proposed microservices architecture, the Visits team was already responsible for the booking form, the booking logic and the visit records. The team could also deploy its service independently. So what makes a self-contained system different? <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

While a microservice may provide its functionality through an API alone, a self-contained system provides its own user interface, business logic and data. Particular emphasis is placed on allowing the system to perform its primary tasks without having to wait for responses from other systems. <sup><a href="#ref-1">[1]</a></sup>

Note that the two approaches are not mutually exclusive. A self-contained system may itself consist of several microservices. <sup><a href="#ref-1">[1]</a></sup>

To understand the importance of this independence, let’s return to our booking example. In the microservices architecture discussed in the previous chapter, the Visits service contacts the Owners service whenever a receptionist submits a booking. In our SCS design, the Visits system instead performs the ownership check using its own local records.

Of course, we could also have chosen this approach in our microservices architecture. By comparing our microservices and SCS designs, we can see how the way applications exchange information affects their ability to continue operating when another application is unavailable.

<a id="booking-a-visit-in-the-pet-clinic"></a>

## Booking a visit across self-contained systems

In the original Spring PetClinic application, the receptionist can click **Add Visit** on an owner’s page to open the booking form. The link contains the IDs of both the owner and the selected pet. Since both pages belong to the same application, the receptionist simply navigates from one page to another. <sup><a href="#ref-3">[3]</a></sup>

In our proposed design, the clinic’s software consists of three separate web applications. Owners manages owner and pet records, Visits handles bookings and Vets provides the vet directory.

How can the receptionist still navigate from an owner’s page to the booking form if the two pages belong to different applications?

As shown in <a href="#proposed-scs" data-caption-ref>the proposed architecture diagram</a>, the Owners system simply provides a link to the booking form in the Visits system. Take a closer look at the two arrows connecting these systems. Although both arrows connect the same systems, they serve different purposes.

- The **solid arrow** represents the link that the receptionist follows from the owner’s page to the booking form.
- The **dashed arrow** represents the updates that the Owners system sends to the Visits system whenever relevant pet records change.

<figure class="architecture-figure" id="proposed-scs">
<div class="surface">
<div class="diagram-scroll" data-fit-by-default tabindex="0" role="region" aria-label="Self-contained systems diagram">
<img src="../../diagrams/scs-structure.svg" width="1160" height="370" alt="Owners, Visits and Vets each own their pages, rules and records. A browser link opens Visits from Owners. Separately, Owners sends pet updates to a local copy in Visits." />
</div>
<div class="diagram-legend">The browser follows the solid arrow to open the booking form. Owners sends pet updates separately along the dashed arrow. Each box shows the pages, logic and data owned by one team.</div>
</div>
<figcaption>Proposed SCS design for the pet clinic. Each system is responsible for its own user interface, business logic and data. <sup><a href="#ref-1">[1]</a></sup></figcaption>
</figure>

Clicking **Add Visit** could, for example, open the booking form in the Visits system using the following URL path: `/visits/new?ownerId=42&petId=7`.

The two IDs tell the Visits system which owner and pet the receptionist has selected. When the receptionist submits the form, the Visits system checks its local records to determine whether pet `7` actually belongs to owner `42`.

But what if the Owners system were unavailable and the receptionist could no longer access the owner’s page?

The receptionist can also open the Visits system directly and enter the owner and pet IDs manually. As long as the necessary ownership information is available in its local records, the Visits system can still process the booking.

### Keeping the booking data up to date

Before the Visits system can use its local records, it first needs to obtain the ownership information for the pets already registered at the clinic. For example, the Owners system could provide an initial copy of the relevant records.

But what happens when a new pet is registered or an existing pet changes owners? How does the Visits system keep its copy up to date?

Let’s return to the example of Leo changing owners. Once the Owners system has recorded the transfer, it publishes a message describing what has happened. A message of this kind is used to communicate an **event**, in this case a change in pet ownership.

Suppose Leo has the ID `7` and is registered to owner `42`. The following example shows what a `PetChanged` event could look like in our proposed design.

<p class="code-source"><span><strong>PetChanged</strong><small>Proposed event</small></span></p>

```json
{
  "type": "PetChanged",
  "petId": 7,
  "ownerId": 42,
  "version": 7,
  "active": true
}
```

When the Visits system receives this event, it updates its local records. It can now verify that pet 7 is active and belongs to owner 42.

If Leo is subsequently transferred to owner `56`, the Owners system records the change and publishes another `PetChanged` event. This time, the `ownerId` is `56` and the `version` is `8`.

The Owners system can complete the transfer without waiting for the Visits system to apply the update. This is an example of **asynchronous communication**. Until the Visits system processes the event, it still has Leo registered to owner `42`. <sup><a href="#ref-1">[1]</a></sup>

Why include a version number in each event? Suppose the Visits system has already applied version `8` when it receives another copy of version `7`. If it applied that update as well, Leo would once again appear to belong to owner `42`.

In our design, the version number increases each time a pet’s record changes. The Visits system can therefore ignore any update whose version is less than or equal to the one it has already stored for that pet.

When the clinic first introduces the Visits system, it also needs an initial copy of the relevant pet records. Otherwise, a pet whose details never change might never appear in the Visits system.

### What if an update is never sent?

What if the Owners system saves Leo’s new owner in its database but crashes before it can publish the event? When the system starts again, its records correctly show that Leo belongs to owner `56`. The Visits system, however, may never learn about the transfer.

One way to address this problem is the **transactional outbox pattern**. The Owners system saves the updated pet record and the event waiting to be published in the same database transaction. Either both are saved or neither is. <sup><a href="#ref-4">[4]</a></sup>

A separate background process publishes the events stored in the outbox. If the Owners system crashes after saving the transfer, the event is still available when the system starts again. <sup><a href="#ref-4">[4]</a></sup>

What if the background process publishes the event but stops before recording that it has done so? It may publish the same event again when it restarts. This is one situation in which the version number allows the Visits system to recognise a duplicate. <sup><a href="#ref-4">[4]</a></sup>

### What happens when the local data is out of date?

Even when updates are delivered reliably, there may be a delay between a change in the Owners system and its arrival in the Visits system. <a href="#local-booking-options" data-caption-ref>The table of booking options</a> illustrates how this delay can affect the receptionist’s ability to book a visit.

<div class="table-scroll">

<table id="local-booking-options">
  <caption><span>Booking options when the local ownership data is incomplete or out of date.</span></caption>
  <thead>
    <tr>
      <th scope="col">What has happened</th>
      <th scope="col">What the receptionist can do in this design</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Owners is down. Visits already knows the selected owner and pet, and its copy marks the pet as active.</th>
      <td>Open Visits directly and book using the local record.</td>
    </tr>
    <tr>
      <th scope="row">Owners registered a new pet, but Visits has not received the update.</th>
      <td>Try the numbers again once the update arrives. Visits cannot confirm a booking for an unknown pet.</td>
    </tr>
    <tr>
      <th scope="row">Visits has yet to apply the transfer from owner 42 to owner 56.</th>
      <td>A booking for owner 42 can still pass the local check.</td>
    </tr>
  </tbody>
</table>

</div>

Let’s follow Leo’s transfer from owner `42` to owner `56` in the simulation. Select **Update pending** and compare the owner recorded in each system. For which owner does the Visits system accept a booking at this point?

Now select **Update applied**. What has changed in the Visits system?

<section class="interaction booking-scenario surface" data-booking-scenario="scs" aria-labelledby="ownership-transfer-title" hidden>
  <h4 id="ownership-transfer-title">Follow a pet transfer</h4>
  <p>Pet 7 stays active and the booking date is valid. Follow the transfer and see what Visits does with a booking for each owner.</p>
  <p class="simulation-note">This example runs in your browser. It saves no visits.</p>
  <div class="interaction-controls" role="group" aria-label="Stage of the transfer">
    <button type="button" class="choice-control" data-scenario="before" aria-pressed="true">Before transfer</button>
    <button type="button" class="choice-control" data-scenario="transferred" aria-pressed="false">Update pending</button>
    <button type="button" class="choice-control" data-scenario="applied" aria-pressed="false">Update applied</button>
  </div>
  <div class="interaction-result" role="status" aria-atomic="true">
    <dl class="booking-scenario-state">
      <div class="surface"><dt>Current owner in Owners</dt><dd data-field="owners"></dd></div>
      <div class="surface"><dt>Last known owner in Visits</dt><dd data-field="visits"></dd></div>
    </dl>
    <p data-field="delivery"></p>
    <dl class="booking-scenario-state">
      <div class="surface"><dt>Book for owner 42</dt><dd data-field="owner42"></dd></div>
      <div class="surface"><dt>Book for owner 56</dt><dd data-field="owner56"></dd></div>
    </dl>
  </div>
</section>
<script type="module" src="../../interactions/booking-scenarios.js"></script>

While the update is pending, the Visits system still accepts a booking for owner 42 and rejects a booking for owner 56. Once the update has been applied, the outcome is reversed, even though the booking logic itself has remained unchanged.

As we saw in the previous chapter, this is an example of **eventual consistency**. If no further changes occur and all outstanding updates are applied successfully, both systems eventually agree on who owns Leo.

For the clinic, this introduces a trade-off between **availability** and **data consistency**. The receptionist can continue booking visits for known pets during an outage, but the clinic needs to decide whether it can accept a booking based on outdated ownership information.

If the clinic requires every booking to reflect the latest ownership information, however, relying on a local copy alone is insufficient. Sending updates more frequently may reduce the delay, but it cannot eliminate it entirely.

## Comparing the system architectures

We’ve now explored four different ways of organising the software behind the veterinary clinic. Let’s return to the questions introduced at the beginning of this section.

If the team responsible for the vet directory needs more time to finish a feature, can the booking team still release its changes? And if the part of the system responsible for managing owner records becomes temporarily unavailable, can the receptionist continue booking visits?

<a href="#system-architecture-comparison" data-caption-ref>The comparison table</a> compares the four designs used throughout these chapters. Keep in mind that some of the differences reflect decisions made specifically for our examples, particularly the way ownership information is exchanged. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

<div class="table-scroll responsive-comparison" data-scroll-label="System architecture comparison">
  <table role="table" id="system-architecture-comparison">
    <caption><span>Release boundaries and the impact of an Owners outage across four designs.</span></caption>
    <thead role="rowgroup">
      <tr role="row">
        <th scope="col" role="columnheader">Booking question</th>
        <th scope="col" role="columnheader"><a href="../monolith/">Monolith</a></th>
        <th scope="col" role="columnheader"><a href="../modular-monolith/">Modular monolith</a></th>
        <th scope="col" role="columnheader"><a href="../microservices/">Microservices example</a></th>
        <th scope="col" role="columnheader"><a href="#booking-a-visit-in-the-pet-clinic">SCS example</a></th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row">
        <th scope="row" role="rowheader">What gets released together?</th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Monolith</span>The whole clinic application</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Modular monolith</span>The whole clinic application, including its modules</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Microservices example</span>Each service has its own release</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">SCS example</span>Each web application has its own release</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader">Where is ownership checked?</th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Monolith</span>In the clinic application</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Modular monolith</span>In the same process, using the owner module</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Microservices example</span>Visits calls Owners and waits</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">SCS example</span>Visits checks its local copy</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader">What if the original owner records are unavailable?</th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Monolith</span>Booking needs the application's owner records</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Modular monolith</span>The module boundary still leaves booking dependent on those records</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Microservices example</span>A timeout stops the booking</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">SCS example</span>Known pets can still be booked if the local copy is available</td>
      </tr>
      <tr role="row">
        <th scope="row" role="rowheader">What must the team look after?</th>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Monolith</span>One release for all features</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Modular monolith</span>The interfaces between modules</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">Microservices example</span>Network calls and failures during a request</td>
        <td role="cell"><span class="comparison-label" aria-hidden="true">SCS example</span>Delivery of updates and the effect of older data on bookings</td>
      </tr>
    </tbody>
  </table>
</div>

Notice that introducing module boundaries in the modular monolith changes how the developers organise the code, while the application is still deployed as a single unit. In both of our distributed designs, the Visits team can release the new booking form independently of the Vets team.

What happens during an outage depends on how the Visits team implements the ownership check. By keeping a local copy, the team can allow bookings to continue while the Owners system is unavailable, provided the clinic accepts the risk of using outdated information.

## Where Independent Systems Architecture fits

Throughout the last two chapters, we’ve seen how individual teams can develop and deploy their software independently. However, the systems they build still need to communicate and understand the information they exchange.

Consider the `PetChanged` event. The Owners and Visits teams need to agree on what the `ownerId` represents and how the `version` number changes when a pet record is updated.

But do the two teams also need to use the same database technology? And should the Visits team have to modify its application whenever the Owners team changes the way it stores pet records?

<a id="standardise-the-boundary"></a>
The next chapter introduces [Independent Systems Architecture (ISA)](../independent-systems-architecture/), a set of principles that helps teams address these questions.

## References

<a id="ref-1"></a>
**[1]** INNOQ and the SCS community, "[Self-contained Systems](https://scs-architecture.org/)," sections "Characteristics" and "The Idea," and "[SCS vs. Microservices](https://scs-architecture.org/vs-ms.html)." Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," 25 March 2014, sections "Componentization via Services" and "Organized around Business Capabilities." Accessed 18 November 2026.

<a id="ref-3"></a>
**[3]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/resources/templates/owners/ownerDetails.html#L73" target="_blank" rel="noopener noreferrer">owner page template</a>. Accessed 15 December 2026.

<a id="ref-4"></a>
**[4]** Chris Richardson, "[Pattern: Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)," sections "Solution" and "Resulting context." Accessed 18 November 2026.
