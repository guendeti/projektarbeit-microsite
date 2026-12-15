---
layout: ../../layouts/ChapterLayout.astro
title: 'Self-contained Systems'
description: "Explore a proposed design for the Spring PetClinic application and see how delayed ownership updates affect bookings."
---

A pet owner arrives at the veterinary clinic with a sick cat. As the receptionist tries to book a visit, the system responsible for managing owner records suddenly becomes unavailable.

Does this mean the receptionist can no longer book the visit?

In our [microservices example](../microservices/), the booking service needs a response from the Owners service before it can confirm a booking. But what if the booking system already had all the information it needed?

This is one of the ideas behind a **self-contained system (SCS)**. A self-contained system brings together the user interface, business logic and data required to support a particular business area. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

A self-contained system is designed to handle its primary business tasks independently. In our proposed design, the Visits system maintains a local copy of the ownership information it needs to confirm bookings. This allows receptionists to continue booking known pets during an outage, although recent ownership changes may not yet be reflected in the local records.

## What makes a system self-contained?

Let’s return to the example of adding an expected duration to a visit. To implement this feature, the developers need to update the booking form, introduce a rule that validates the duration and extend the visit record to store it.

In a self-contained system, the same team is responsible for all three parts. Together, they form what is often referred to as a **vertical slice** of the application, extending from the user interface through the business logic to the stored data. <sup><a href="#ref-1">[1]</a></sup>

Because the Visits team controls the entire booking functionality, it can implement and release the change independently. While receptionists use the web form, a mobile app could book a visit through an application programming interface (API). This lets the app send the booking details directly to Visits without opening the form.

Being self-contained also means being careful about what is shared between systems.

For example, the Owners system can provide a link to the booking form without implementing its own version of the booking rules. This keeps the responsibility for booking visits within the Visits system.

Technical libraries, such as database drivers, can still be shared. Two systems might even use separate schemas on the same database server to reduce operating costs. However, this introduces a shared point of failure, since an outage of that server could affect both systems. <sup><a href="#ref-1">[1]</a></sup>

## How do self-contained systems differ from microservices?

At first glance, microservices and self-contained systems may appear very similar. Both approaches encourage independent deployments, clearly defined responsibilities and ownership by individual teams. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

A self-contained system places particular emphasis on providing a complete business capability, including its own user interface, business logic and data. A microservice, on the other hand, may provide a more narrowly defined capability through an API and does not necessarily include a user interface.

The two approaches can also be combined. A self-contained system may internally consist of several microservices. <sup><a href="#ref-1">[1]</a></sup>

In our clinic examples, both designs allow the Visits team to release its booking functionality independently. The difference becomes apparent when the receptionist submits a booking. In the microservices example, Visits waits for a response from Owners. In the self-contained systems example, Visits checks its own local records.

A microservice could also maintain a local copy of this information. The examples deliberately use different approaches to illustrate how communication decisions affect the availability of a system.

<a id="booking-a-visit-in-the-pet-clinic"></a>

## Booking a visit across self-contained systems

In the original Spring PetClinic application, the receptionist can click **Add Visit** on an owner’s page to open the booking form. The link contains the identifiers of both the owner and the selected pet. Since both pages belong to the same application, the transition is straightforward. <sup><a href="#ref-3">[3]</a></sup>

In our proposed design, however, the clinic operates three separate web applications. Owners manages owner and pet records, Visits handles bookings, and Vets provides the vet directory.

Take a closer look at the two arrows connecting Owners and Visits in the diagram below. Although both arrows connect the same systems, they serve very different purposes.

- The **solid arrow** represents the link that the receptionist follows from the owner’s page to the booking form.
- The **dashed arrow** represents the updates that the Owners system sends to the Visits system independently of the receptionist’s actions.

<figure class="architecture-figure">
<div class="surface">
<div class="diagram-scroll" tabindex="0" role="region" aria-label="Self-contained systems diagram">
<img src="../../diagrams/scs-structure.svg" width="1160" height="370" alt="Owners, Visits and Vets each own their pages, rules and records. A browser link opens Visits from Owners. Separately, Owners sends pet updates to a local copy in Visits." />
</div>
<div class="diagram-legend">The browser follows the solid arrow to open the booking form. Owners sends pet updates separately along the dashed arrow. Each box shows the pages, logic and data owned by one team.</div>
</div>
<figcaption>Proposed SCS design for the pet clinic. Visits can use a pet update for many later bookings. Clicking the link does not trigger an update. Own diagram based on the SCS characteristics. <sup><a href="#ref-1">[1]</a></sup></figcaption>
</figure>

For example, clicking **Add Visit** could open `/visits/new?ownerId=42&petId=7`.

The two identifiers tell the Visits system which owner and pet the receptionist has selected. When the form is submitted, the system verifies this information against its own local records.

But what happens if the Owners system is unavailable and the receptionist cannot access the link in the first place?

In that case, the receptionist can open the Visits system directly and enter the owner and pet numbers manually. As long as the required information is available locally, the booking process can continue.

### Keeping the booking data up to date

If the Visits system relies on a local copy of the ownership information, how does it find out when something changes?

Whenever an important change occurs, the Owners system can publish a message describing the updated pet record. This type of message is known as an **event**.

Suppose a pet with the ID 7 has just been assigned to an owner with the ID 42. The following example shows what a `PetChanged` event could look like in our proposed design.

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

Suppose the pet is later transferred to owner 56. The Owners system records the change and publishes another event. However, the Visits system continues to use the previous ownership information until it receives and processes that event. Existing visits retain the owner recorded at booking.

Each update includes a `version` number that increases whenever the pet record changes. By comparing version numbers, the Visits system can recognise and ignore duplicate or outdated updates.

To begin operating, the Visits system also needs an initial copy of the relevant pet records. Subsequent events can then keep that information up to date.

### What if an update is never sent?

Imagine the Owners system successfully saves a change to its database but crashes before it can send the corresponding event. The Visits system might never learn about the change.

One way to address this problem is the **transactional outbox pattern**. The Owners system saves both the updated pet record and the outgoing event within the same database transaction. A background process then publishes the event and can retry the operation if delivery fails. <sup><a href="#ref-4">[4]</a></sup>

### What happens when the local data is out of date?

Even when updates are delivered reliably, there may be a delay between a change in the Owners system and its arrival in the Visits system. The following examples illustrate how this delay can affect the receptionist’s ability to book a visit.

<div class="table-scroll">

| What has happened | What the receptionist can do in this design |
| --- | --- |
| Owners is down. Visits already knows the selected owner and pet, and its copy marks the pet as active. | Open Visits directly and book using the local record. |
| Owners registered a new pet, but Visits has not received the update. | Try the numbers again once the update arrives. Visits cannot confirm a booking for an unknown pet. |
| Visits has yet to apply the transfer from owner 42 to owner 56. | A booking for owner 42 can still pass the local check. |

</div>

In the following simulation, a pet is transferred from owner 42 to owner 56. Try booking a visit for the new owner while the update is still pending. Then apply the update and repeat the booking.

Pay attention to which record the Visits system uses to make its decision.

<section class="interaction booking-scenario surface" data-booking-scenario="scs" aria-labelledby="ownership-transfer-title" hidden>
  <h4 id="ownership-transfer-title">Follow a pet transfer</h4>
  <p>Pet 7 stays active and the booking date is valid. Follow the transfer and see what Visits would do with a booking for each owner.</p>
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

This illustrates an important trade-off between **availability** and **data consistency**. By accepting a temporary delay in ownership updates, the clinic can continue booking known pets even when the Owners system is unavailable.

If the clinic requires every booking to reflect the latest ownership information, however, relying on a local copy alone is insufficient. Sending updates more frequently may reduce the delay, but it cannot eliminate it entirely.

## Comparing the system architectures

We’ve now explored four different ways of organising the software behind the veterinary clinic. Let’s return to the questions introduced at the beginning of this section.

Can the booking team release changes independently? Where does the application verify pet ownership? And what happens when the original owner records become unavailable?

The following table compares the four designs used throughout these chapters. Keep in mind that some of the differences reflect decisions made specifically for our examples, particularly the way ownership information is exchanged. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-2">[2]</a></sup>

<div class="table-scroll responsive-comparison" data-scroll-label="System architecture comparison">
  <table role="table" aria-labelledby="comparing-the-system-architectures">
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

All four architectures still leave the developers with another important decision. How should the code inside each application be organised? We’ll explore this question in the section on [Application Architecture](../../topics/application-architecture/).

## Where Independent Systems Architecture fits

Throughout the last two chapters, we’ve seen how individual teams can develop and deploy their software independently. However, the systems they build still need to communicate and understand the information they exchange.

For example, how does the Visits system know which ownership update is the most recent? And how can the Owners team change its internal implementation without breaking the booking process?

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
