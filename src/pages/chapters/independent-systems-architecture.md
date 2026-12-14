---
layout: ../../layouts/ChapterLayout.astro
title: 'Independent Systems Architecture'
description: "See which decisions independent PetClinic systems need to share and which each team can make locally."
---

[Microservices](../microservices/) and [self-contained systems](../scs-and-isa/) can release independently, yet their teams still need to agree on how they work together. **Independent Systems Architecture (ISA)** describes practices that help teams make those shared decisions. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

Agree on what crosses the boundary between systems, such as interfaces, event fields and how failures are handled. Within that agreement, each team can organise its own application and data.

## Shared and local decisions

Take the [ownership update in the SCS example](../scs-and-isa/#booking-a-visit-in-the-pet-clinic). Suppose Visits receives the complete state for version 8 of a pet and then receives version 7. If both teams agree that versions increase for each pet, Visits can recognise version 7 as older and ignore it. The teams share that rule, while Visits can choose how to store the last applied version. That agreement belongs to the **macro architecture**, the decisions shared across modules. The storage choice is part of its **micro architecture**, the decisions the Visits team can make locally. <sup><a href="#ref-1">[1]</a></sup>

## Principles for independent systems

The nine ISA principles below use *must* for requirements and *should* where the authors allow exceptions. The clinic examples illustrate what each principle means in practice. <sup><a href="#ref-1">[1]</a></sup>

<div class="table-scroll">

| ISA principle | Strength | Example in the pet clinic |
| --- | --- | --- |
| 1. Access modules through their interfaces. | Must | Visits receives published pet updates. Owners keeps its tables private. |
| 2. Separate shared and local design decisions. | Must | Both teams agree on the event fields. Each chooses its own database layout. |
| 3. Run modules separately. | Must | Owners, Visits and Vets run in separate processes and can be released separately. |
| 4. Agree on a limited set of ways to communicate. | Must | The teams use web links for navigation and one messaging protocol for updates. |
| 5. Agree on metadata. | Must | Each system recognises the same information about the signed-in receptionist. |
| 6. Give each module its own continuous delivery pipeline. | Must | Visits can build, test and release a new booking form on its own. |
| 7. Use common operating practices. | Should | The teams can find a failed update through familiar logs and alerts. |
| 8. Apply shared standards at the interface. | Should | The event format is agreed across teams. Each can choose its own JSON library. |
| 9. Design for failures and recovery. | Must | Visits can use local records during an outage and resume on another host after a crash with its saved bookings intact. |

</div>

<aside class="chapter-fun-fact" aria-labelledby="standardise-the-boundary">
  <img src="../../clinic/bird.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="standardise-the-boundary">Standardise the boundary, not the inside</strong><br />
    A shipping container can travel by ship, train and truck because these transport systems agree on common standards. <sup><a href="#ref-2">[2]</a></sup></p>
    <p>Similarly, independently developed software systems can agree on shared interfaces without having to follow the same internal architecture. <sup><a href="#ref-1">[1]</a></sup></p>
  </div>
</aside>

<figure class="architecture-figure">
  <img class="analogy-diagram" src="../../diagrams/intermodal-containers.svg" width="600" height="188" alt="A ship, a train and a truck each carry the same type of orange freight container." loading="lazy" decoding="async" />
  <figcaption>The vehicles work differently. Each can carry the same standard container.</figcaption>
</figure>

## References

<a id="ref-1"></a>
**[1]** ISA contributors, “[Independent Systems Architecture](https://isa-principles.org/),” sections “Terms” and “Principles.” Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** International Organization for Standardization, “[ISO 668:2020: Series 1 freight containers](https://www.iso.org/standard/76912.html),” classification, dimensions and ratings. IMO, ILO and UNECE, [*Code of Practice for Packing of Cargo Transport Units*](https://unece.org/sites/default/files/2023-09/CTU_Code_English.pdf#page=44), Annex 2, §1.1, on intermodal transport. Accessed 13 December 2026.
