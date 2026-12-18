---
layout: ../../layouts/ChapterLayout.astro
title: 'Layered Architecture'
description: "See how moving the booking logic into a service layer in the Spring PetClinic application changes who can reuse it and what it depends on."
---

Receptionists at the clinic enter appointments one at a time through a web form. Suppose the clinic would now like to import an entire week’s appointments from a file.

Regardless of how an appointment is entered, the same booking rules should apply. For example, neither the web form nor the file import should accept a visit scheduled in the past.

But if the date check is implemented directly inside the web controller, how could a file importer reuse it?

**Layered Architecture** addresses this type of problem by organising application code into layers, each responsible for a particular aspect of the application. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

Layered Architecture separates responsibilities such as handling user input, applying business rules and accessing stored data. In our refactored version of the Spring PetClinic application, the booking rules move into a service that different parts of the application can use. <sup><a href="#ref-1">[1]</a></sup>

## Three layers in one application

Although the number and purpose of layers can vary between applications, a common approach is to distinguish between three layers. To understand their responsibilities, consider what happens when a receptionist tries to book a visit for today. <sup><a href="#ref-1">[1]</a></sup>

### Presentation layer

The presentation layer handles the interaction between the user and the application. In our example, it receives the information submitted through the booking form and displays a message if the requested date is invalid.

### Business layer

The business layer contains the logic that determines how the application behaves. In the veterinary clinic, this includes checking whether the requested visit date is in the future and whether the selected pet belongs to the specified owner.

### Data access layer

The data access layer is responsible for retrieving and storing information. For example, it retrieves the owner record from the database and saves the updated record after a successful booking.

### Layers and tiers

When discussing layered applications, you may also come across the term tier. Although the two terms are closely related, they describe different aspects of an application.

A **layer** describes how responsibilities are organised within the code, whereas a **tier** describes where parts of the software run or are deployed. <sup><a href="#ref-1">[1]</a></sup>

In our example, all three layers run within the same Spring Boot application. In the [PostgreSQL configuration](../monolith/#what-one-release-boundary-means), the database runs on a separate tier.

<a id="reading-the-dependencies"></a>

## How the layers depend on each other

Separating responsibilities into layers also raises the question of how those layers should interact.

In a strictly layered architecture, each layer can only call the layer directly below it. For example, the presentation layer would access the database through the business layer. Other variations allow individual layers to be bypassed for specific tasks.

In <a href="#layered-dependencies" data-caption-ref>the dependency diagram</a>, follow the solid arrows from the controller to the booking service and finally to the repository. Each arrow represents a dependency in the source code.

<figure class="architecture-figure" id="layered-dependencies">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Layered architecture diagram">
<img src="../../diagrams/layered-dependencies.svg" width="960" height="320" alt="For booking, LayeredVisitController uses VisitService, which uses OwnerRepository. For form display the controller also depends on OwnerRepository and passes it to VisitFormModel." />
</div>
<figcaption>Our <a href="https://github.com/guendeti/spring-petclinic/tree/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered" target="_blank" rel="noopener noreferrer">Layered Architecture implementation</a> uses three logical layers in one application. The dashed arrow skips the service because the controller also supplies the repository when preparing the form. <sup><a href="#ref-1">[1]</a></sup></figcaption>
</figure>

You may have noticed an additional dashed arrow connecting the controller directly to the repository. Why does the controller still need access to the data access layer?

You may have noticed the dashed arrow connecting the controller directly to the data access layer. Why does the controller still need access to the repository if we've introduced a service layer?

When displaying the booking form, the controller needs information about the selected owner and pet. It passes the repository to a shared helper called `VisitFormModel`, which retrieves that information.

Our implementation therefore uses a relaxed form of Layered Architecture. Preparing the form can bypass the business layer, while submitting a valid booking goes through `VisitService`.

## Refactoring the booking into a service layer

Let’s return to the idea of importing appointments from a file. To understand why the original implementation makes it difficult to reuse the booking rules, we first need to examine where those rules are currently implemented.

### Before the refactoring

In the original Spring PetClinic application, the `VisitController` processes the booking form. It also determines whether the requested date is valid and how an invalid date should be communicated to the receptionist. <sup><a href="#ref-2">[2]</a></sup>

<p class="code-source"><span><strong>VisitController.java</strong><small>Original Spring PetClinic · Lines 100–102</small></span><a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L100-L102" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitController.java lines 100 to 102 (opens in a new tab)">View on GitHub</a></p>

```java
if (visit.getDate() != null && !visit.getDate().isAfter(LocalDate.now())) {
    result.rejectValue("date", "typeMismatch.visitDate");
}
```

Notice that the controller makes two decisions here. It determines whether the date satisfies the booking rule and how the application should respond when that rule is violated.

A file importer would need to apply the same date rule, but it would probably report an invalid appointment differently, for example by identifying the corresponding row in the file.

### After the refactoring

To make the booking logic reusable, we’ve introduced a separate class called `VisitService`. The controller remains responsible for handling the web request, while the service takes responsibility for processing the booking. <sup><a href="#ref-3">[3]</a></sup>

As you examine the following code, look at what happens inside the `try` block. Where has the comparison between the requested date and today’s date gone?

<p class="code-source"><span><strong>LayeredVisitController.java</strong><small>Our refactoring · Lines 74–83</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered/LayeredVisitController.java#L74-L83" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: LayeredVisitController.java lines 74 to 83 (opens in a new tab)">View on GitHub</a></p>

```java
if (!result.hasErrors()) {
    try {
        visitService.bookVisit(ownerId, petId, visit);
        redirectAttributes.addFlashAttribute("message", "Your visit has been booked");
        return "redirect:/owners/{ownerId}";
    }
    catch (InvalidVisitDateException ex) {
        result.rejectValue("date", "typeMismatch.visitDate");
    }
}
```

The date check is now implemented in the `bookVisit()` method of the `VisitService` class. This method also verifies that the selected pet belongs to the specified owner before saving the visit.

<p class="code-source"><span><strong>VisitService.java</strong><small>Our refactoring · Lines 34–46</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered/VisitService.java#L34-L46" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitService.java lines 34 to 46 (opens in a new tab)">View on GitHub</a></p>

```java
public void bookVisit(int ownerId, int petId, Visit visit) {
    LocalDate date = visit.getDate();
    if (date == null || !date.isAfter(LocalDate.now())) {
        throw new InvalidVisitDateException(date);
    }
    Owner owner = owners.findById(ownerId)
        .orElseThrow(() -> new IllegalArgumentException("Owner not found with id: " + ownerId));
    if (owner.getPet(petId) == null) {
        throw new IllegalArgumentException("Pet with id " + petId + " not found for owner with id " + ownerId);
    }
    owner.addVisit(petId, visit);
    owners.save(owner);
}
```

The first condition rejects a missing date, today’s date or a date in the past before any owner records are retrieved. If the requested date is valid, the service retrieves the owner and verifies that the selected pet belongs to them.

Once both checks have passed, `addVisit()` updates the pet’s visit history in memory, and `save()` asks the repository to persist the updated owner record.

Both the web <a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/main/java/org/springframework/samples/petclinic/visits/layered/LayeredVisitController.java#L74-L85" target="_blank" rel="noopener noreferrer">controller</a> and a future file importer could now call the same booking operation while handling errors in a way that suits their respective users.

## Can the file import reuse all the validation rules?

What happens if an appointment in the file has a valid date and refers to the correct pet, but the description is missing?

When the receptionist submits the web form, Spring uses `@Valid` to check that the description contains text and does not exceed 255 characters. Calling `bookVisit()` directly from a file importer would bypass this particular validation step. <sup><a href="#ref-2">[2]</a></sup>

If both entry points need to enforce the same description requirements, the developers would have to introduce an explicit validation step in the importer or move that responsibility into the service as well.

## Can we test the rule without a database?

Suppose we want to verify that the booking service rejects a visit scheduled for today. Do we really need to start a database to test this rule?

The `VisitService` receives an `OwnerRepository` through its constructor. Instead of creating the repository itself, the service relies on the caller to provide it. This technique is known as **dependency injection**. <sup><a href="#ref-5">[5]</a></sup>

In a running application, Spring provides the repository implementation. In a test, however, we can supply a **mock**, a test object that allows us to verify how the service interacts with the repository.

Pay particular attention to the final line of the following test.

<p class="code-source"><span><strong>LayeredServiceTests.java</strong><small>Our tests · Lines 33–42</small></span><a href="https://github.com/guendeti/spring-petclinic/blob/8d28f467305d46061274c7817688c0651de54cb3/src/test/java/org/springframework/samples/petclinic/visits/LayeredServiceTests.java#L33-L42" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: LayeredServiceTests.java lines 33 to 42 (opens in a new tab)">View on GitHub</a></p>

```java
@Test
void rejectsTodayBeforeReadingOwners() {
    OwnerRepository owners = mock(OwnerRepository.class);
    VisitService service = new VisitService(owners);
    Visit visit = new Visit();
    visit.setDate(LocalDate.now());

    assertThatThrownBy(() -> service.bookVisit(1, 1, visit)).isInstanceOf(InvalidVisitDateException.class);
    verifyNoInteractions(owners);
}
```

The `verifyNoInteractions()` call confirms that the service rejected the invalid date without attempting to retrieve or save any records. The [shared tests](../architecture-comparison/#what-the-shared-tests-establish) also check what the application actually saves.

## How independent is the business layer?

Although we can test the date rule without starting a database, the booking service still depends on `OwnerRepository`. This Spring Data JPA interface lets the service load and save owner records without writing its own database queries. The service also works with the `Owner` and `Visit` classes, which are mapped to database tables. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-4">[4]</a></sup>

Suppose the clinic decides to store visits independently of owner records. The date rule stays the same, but the service currently saves a visit by calling `owners.save(owner)`. The developers would therefore have to change the booking service as well.

Moving the booking rules into a service gives the developers a single place to maintain and test them. The service still needs to know how a visit is stored, though.

But could we take this separation a step further? What if the booking logic could operate without knowing anything about Spring Data or the way visits are stored?

This is one of the questions we’ll explore in [Clean Architecture](../clean-architecture/).

## References

<a id="ref-1"></a>
**[1]** Martin Fowler, "[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)," 26 August 2015. Accessed 18 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`. <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">Original date check and save</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/Visit.java#L39-L45" target="_blank" rel="noopener noreferrer">visit date and description constraints</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/OwnerRepository.java#L36" target="_blank" rel="noopener noreferrer">owner repository interface</a>. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-3"></a>
**[3]** Randy Stafford, "[Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html)," in Martin Fowler's *Patterns of Enterprise Application Architecture*, online entry dated 5 March 2003. Accessed 18 November 2026.

<a id="ref-4"></a>
**[4]** Jeffrey Palermo, "[The Onion Architecture: Part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/)," 29 July 2008, discussion of dependencies on data access in traditional layered applications. Accessed 18 November 2026.

<a id="ref-5"></a>
**[5]** Martin Fowler, "[Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html)," 23 January 2004, section "Forms of Dependency Injection." Accessed 15 December 2026.
