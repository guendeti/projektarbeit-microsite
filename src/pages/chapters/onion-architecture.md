---
layout: ../../layouts/ChapterLayout.astro
title: 'Onion Architecture'
description: "See how the PetOwner domain model makes booking decisions and how outer adapters depend on its repository interface."
---

Imagine a receptionist booking a vaccination for tomorrow. The requested date is valid, but the receptionist accidentally selects a pet belonging to a different owner.

Which part of the application should be responsible for detecting this mistake?

One possibility is to let a booking service retrieve the necessary information and perform the check. Another is to represent the owner as an object that already knows which pets belong to them and can make that decision itself.

**Onion Architecture**, introduced by Jeffrey Palermo, places the domain model at the centre of the application. The surrounding layers coordinate the application’s operations and provide access to external technologies. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

Onion Architecture places the domain model and its business rules at the centre of the application. In our implementation, a `PetOwner` object decides whether a visit can be accepted. The application service coordinates the booking, while the surrounding infrastructure handles data storage. <sup><a href="#ref-1">[1]</a></sup>

<a id="reading-the-rings"></a>

## Understanding the layers of Onion Architecture

The name Onion Architecture comes from the way the architecture is typically illustrated. Much like the layers of an onion, the different parts of the application are arranged around a central core. <sup><a href="#ref-1">[1]</a></sup>

Starting at the centre of the diagram, we can distinguish between the following responsibilities in our implementation.

### The domain model

The domain model represents the concepts and rules of the business area the application supports. In our example, these include pet owners, their pets and the conditions under which a visit can be accepted.

### The application layer

The application layer coordinates the steps required to complete an operation. When booking a visit, it retrieves the relevant owner, asks the domain model to evaluate the booking and arranges for the accepted visit to be stored.

### The outer layer

The outer layer contains the technical components that allow the application to interact with its surroundings. In our example, these include the web controller, the database adapter and the tests.

<figure class="architecture-figure">
  <div class="diagram-scroll surface" id="onion-build-views" tabindex="0" role="region" aria-label="Complete Onion Architecture diagram">
    <img src="../../diagrams/onion-architecture.svg" width="760" height="565" alt="PetOwner and its repository interface are in the centre. The application service uses the domain, the controller uses the service, the JPA adapter implements the repository interface, and the tests exercise the domain directly." />
  </div>
  <figcaption>Our <a href="https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion" target="_blank" rel="noopener noreferrer">PetClinic Onion variant</a> places the repository interface beside the domain model. Both designs keep the database implementation outside. <sup><a href="#ref-1">[1]</a></sup></figcaption>
</figure>

The arrows in the diagram represent dependencies in the source code. Code in an outer layer may depend on code further inside the application.

For example, follow the arrow from `PetOwnerTests` directly to `PetOwner`. The test can interact with the domain model without going through the application service. Similarly, the `JpaPetOwnerRepository` depends on an interface defined within the inner part of the application.

<aside class="chapter-fun-fact" aria-labelledby="chopping-the-onion">
  <img src="../../clinic/leo.svg" width="867" height="578" alt="" loading="lazy" decoding="async" />
  <div class="chapter-speech-bubble surface surface-paper">
    <p><strong id="chopping-the-onion">Chopping the Onion</strong><br />
      What happens when you remove the outer layers of an onion? The centre remains. In a similar way, we can examine and test the domain model without starting the web interface or connecting to a database.</p>
  </div>
</aside>

The original Spring PetClinic application checks the date in its web controller and saves the updated owner through `OwnerRepository`. <sup><a href="#ref-2">[2]</a></sup>

In Palermo’s description, repository interfaces typically sit in the ring around the domain model. <sup><a href="#ref-1">[1]</a></sup> In our implementation, we’ve placed `PetOwnerRepository` alongside `PetOwner` in the `domain` package. It describes the operations needed for booking, while the existing Spring Data `OwnerRepository` gives the outer implementation access to stored owners.

## How the domain decides whether to accept a visit

To understand what a domain model looks like in practice, consider what we actually need to know about a pet owner when processing a booking.

The original owner record contains information such as the owner’s name, address and telephone number. However, none of these details are required to determine whether a particular pet belongs to that owner.

For the purpose of booking a visit, our `PetOwner` class therefore contains only the owner’s identifier and the identifiers of their pets.

As you examine the following code, look at how the `bookVisit()` method uses this information to decide whether the visit can be accepted.

<p class="code-source"><span><strong>PetOwner.java</strong><small>Our refactoring · Lines 21–42</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwner.java#L21-L42" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: PetOwner.java lines 21 to 42 (opens in a new tab)">View on GitHub</a></p>

```java
public class PetOwner {

    private final int ownerId;

    private final Set<Integer> petIds;

    public PetOwner(int ownerId, Set<Integer> petIds) {
        this.ownerId = ownerId;
        this.petIds = Set.copyOf(petIds);
    }

    public NewVisit bookVisit(int petId, LocalDate date, String description, LocalDate today) {
        if (date == null || !date.isAfter(today)) {
            throw new InvalidVisitDateException(date);
        }
        if (!petIds.contains(petId)) {
            throw new IllegalArgumentException("Pet with id " + petId + " not found for owner with id " + ownerId);
        }
        return new NewVisit(ownerId, petId, date, description);
    }

}
```

The method first checks whether the requested date is present and lies in the future. It then verifies that the selected pet is among the owner’s registered pets.

If both conditions are satisfied, the method returns a `NewVisit` object containing the information required to store the visit.

At this point, the domain model has made its decision without accessing the database. Saving the accepted visit is a separate responsibility.

The description passes through to `NewVisit`. The web form checks that it contains text and is at most 255 characters long. A caller using the domain object directly would need to arrange description validation separately.

## Coordinating the booking through an application service

If the domain model decides whether a booking is valid, who retrieves the owner record and saves the accepted visit?

These responsibilities are coordinated by an application service called `VisitBookingService`. To access the information it needs, the service uses an interface called `PetOwnerRepository`.

The interface defines two operations. The first retrieves a pet owner by their identifier, returning an empty result if the owner is unknown. The second stores an accepted visit.

<p class="code-source"><span><strong>PetOwnerRepository.java</strong><small>Our refactoring · Lines 20–26</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwnerRepository.java#L20-L26" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: PetOwnerRepository.java lines 20 to 26 (opens in a new tab)">View on GitHub</a></p>

```java
public interface PetOwnerRepository {

    Optional<PetOwner> findOwner(int ownerId);

    void add(NewVisit visit);

}
```

The following implementation shows how the application service combines these operations with the business rules contained in the domain model.

<p class="code-source"><span><strong>VisitBookingService.java</strong><small>Our refactoring · Lines 32–37</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/application/VisitBookingService.java#L32-L37" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitBookingService.java lines 32 to 37 (opens in a new tab)">View on GitHub</a></p>

```java
public void bookVisit(int ownerId, int petId, LocalDate date, String description) {
    PetOwner owner = owners.findOwner(ownerId)
        .orElseThrow(() -> new IllegalArgumentException("Owner not found with id: " + ownerId));
    NewVisit visit = owner.bookVisit(petId, date, description, LocalDate.now());
    owners.add(visit);
}
```

Notice the order in which the operations take place. The service first attempts to retrieve the owner. If the owner exists, it passes the requested booking details and today’s date to the `PetOwner` object.

Only when the domain model accepts the booking does the service ask the repository to store the resulting visit.

In this implementation, the owner is therefore retrieved even when the requested date is invalid. The order follows from the way we’ve written this service. Onion Architecture leaves that choice to the developer.

## Connecting the domain model to the database

The `PetOwnerRepository` interface describes the operations the application requires, but it does not specify how the information is retrieved or stored.

In the outer layer of our application, a class called `JpaPetOwnerRepository` implements this interface using the existing Spring Data repository.

When Spring starts the application, <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/infrastructure/OnionVisitConfiguration.java#L25-L29"><code>OnionVisitConfiguration</code></a> passes the adapter to the service’s constructor. This is **dependency injection**.

The outer adapter depends on the inner interface it implements. This direction of dependency in the source code illustrates **dependency inversion**. <sup><a href="#ref-1">[1]</a></sup>

The following code shows how the adapter converts an owner record from the database into the smaller `PetOwner` object used by the booking logic.

<p class="code-source"><span><strong>JpaPetOwnerRepository.java</strong><small>Our refactoring · Lines 37–41</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/onion/infrastructure/JpaPetOwnerRepository.java#L37-L41" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: JpaPetOwnerRepository.java lines 37 to 41 (opens in a new tab)">View on GitHub</a></p>

```java
@Override
public Optional<PetOwner> findOwner(int ownerId) {
    return owners.findById(ownerId)
        .map(owner -> new PetOwner(ownerId, owner.getPets().stream().map(Pet::getId).collect(Collectors.toSet())));
}
```

The adapter retrieves the owner and extracts the identifiers of their pets. It then creates a `PetOwner` object containing only the information required by the domain model.

When an accepted visit needs to be saved, the adapter performs the corresponding translation in the other direction. It retrieves the stored owner again, creates a JPA `Visit` object and saves the updated record.

The ownership check and the save do not share a single transaction. For example, the pet’s owner could change between the check and the attempt to save the visit. The domain test below tells us which bookings the model accepts. Checking that a visit was actually saved requires exercising the mapping against a database.

The diagram follows the booking operation. To open the form or show it again after an error, `OnionVisitController` also passes the Spring Data repository to the shared form helper.

<a id="testing-the-centre-on-its-own"></a>

## Testing the domain model in isolation

One of the advantages of placing business rules within the domain model becomes particularly apparent when writing tests.

To test the booking rules, we can create a `PetOwner` object directly in our test and specify which pets belong to that owner. We can also provide a fixed reference date instead of relying on the current system date.

In the following example, owner 1 has a single pet with the ID 7, and today’s date is fixed at 2 November 2026.

<p class="code-source"><span><strong>PetOwnerTests.java</strong><small>Our tests · Lines 28–48</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/onion/domain/PetOwnerTests.java#L28-L48" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: PetOwnerTests.java lines 28 to 48 (opens in a new tab)">View on GitHub</a></p>

```java
private static final LocalDate TODAY = LocalDate.of(2026, 11, 2);

private final PetOwner owner = new PetOwner(1, Set.of(7));

@Test
void acceptsVisitForTomorrow() {
    NewVisit visit = owner.bookVisit(7, TODAY.plusDays(1), "Vaccination", TODAY);
    assertThat(visit).isEqualTo(new NewVisit(1, 7, TODAY.plusDays(1), "Vaccination"));
}

@Test
void rejectsVisitForToday() {
    assertThatThrownBy(() -> owner.bookVisit(7, TODAY, "Vaccination", TODAY))
        .isInstanceOf(InvalidVisitDateException.class);
}

@Test
void rejectsPetOfAnotherOwner() {
    assertThatThrownBy(() -> owner.bookVisit(8, TODAY.plusDays(1), "Vaccination", TODAY))
        .isInstanceOf(IllegalArgumentException.class);
}
```

The first test verifies that a visit scheduled for the following day produces the expected `NewVisit` object. The second checks that a visit scheduled for the same day is rejected. The third attempts to book pet 8, which is absent from this owner’s set of pets.

All three scenarios can be tested directly on the domain object without starting Spring, connecting to a database or even providing an in-memory repository.

## How does Onion Architecture compare with Clean and Hexagonal Architecture?

All three approaches share the idea of keeping the business rules independent of external technologies. The differences become easier to understand when we examine how we’ve implemented the booking process. <sup><a href="#ref-1">[1]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

In our [Clean Architecture implementation](../clean-architecture/), the `BookVisitInteractor` checks the requested date and asks the storage interface whether the selected pet belongs to the specified owner.

In our Onion Architecture implementation, the application service first retrieves a `PetOwner` object. The domain object then uses its own information to determine whether the booking is valid.

This also affects how we write our tests. In the [Clean and Hexagonal implementation](../hexagonal-architecture/), we can test the complete booking operation using an in-memory storage adapter. In the Onion implementation, we can test the booking rules directly on the domain object.

These differences reflect the design decisions made in our implementations. Clean Architecture also allows business rules to be placed in domain entities. <sup><a href="#ref-3">[3]</a></sup> Our Clean interactor reads `LocalDate.now()` itself, while the Onion service passes today’s date to the domain object. Either implementation could use a configurable clock to make date-related tests independent of the system date.

## When is Onion Architecture a good choice?

As an application grows, the rules governing its business processes may become increasingly complex. A veterinary clinic might eventually introduce different booking restrictions for certain treatments, animals or appointment types.

A dedicated domain model provides a place to express and test related business rules independently of the surrounding infrastructure. <sup><a href="#ref-1">[1]</a></sup>

However, maintaining a separate domain model also introduces additional work. In our example, the developers need to translate between the existing database entities and the objects used by the booking logic.

For a small application with relatively simple rules, a [layered architecture](../layered-architecture/) may already be sufficient. As the complexity of the business logic increases, the additional separation offered by a dedicated domain model may become more valuable.

**Not meant for everything.** In 2008, Jeffrey Palermo described Onion Architecture as an approach for long-lived business applications and applications with complex behaviour. He explicitly ruled out small websites as a use case for the pattern. <sup><a href="#ref-1">[1]</a></sup>

The [architecture comparison](../architecture-comparison/) follows the same booking across all the variants.

## References

<a id="ref-1"></a>
**[1]** Jeffrey Palermo, "[The Onion Architecture: Part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/)," 29 July 2008, and "[The Onion Architecture: Part 2](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/)," 30 July 2008, practical example of repository interfaces and runtime wiring. Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">original visit form handler</a>. Accessed 15 December 2026.

<a id="ref-3"></a>
**[3]** Robert C. Martin, "[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)," Clean Coder Blog, 13 August 2012, section "Entities." Accessed 18 November 2026.
