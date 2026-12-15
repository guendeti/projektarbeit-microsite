---
layout: ../../layouts/ChapterLayout.astro
title: 'Monolith'
description: "Explore how the Spring PetClinic application combines booking and the vet directory in one deployment."
---

Imagine the receptionists at a veterinary clinic would like to record how long they expect each visit to take. To support this, the developers add a new field to the booking form.

Although the change only affects visit bookings, the developers have to deploy a new version of the entire application, including the unchanged vet directory. Why is that?

The Spring PetClinic application is an example of a **monolith**, an architecture in which the different features of an application are packaged and deployed as a single unit. <sup><a href="#ref-1">[1]</a></sup>

## TL;DR

A monolith combines multiple features in a single deployable application. Developers can organise these features into separate modules, but they are deployed together. If one feature requires more computing resources, the team can run additional instances of the entire application.

## The Spring PetClinic application as a monolith

Let’s take a closer look at how the original Spring PetClinic application is organised. The code responsible for owners, pets and visits is grouped in the `owner` package, while the `vet` package contains the functionality related to the vet directory. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

Although these features are organised into separate packages, the build process combines them into a single Spring Boot JAR file. This is the file that the clinic deploys and runs. <sup><a href="#ref-3">[3]</a></sup>

Follow the requests from the browser in the diagram below. Whether a receptionist wants to book a visit or look up a vet, both requests are handled by the same application. In the configuration shown here, the application stores and retrieves the clinic’s records using a separate PostgreSQL database. <sup><a href="#ref-3">[3]</a></sup>

<figure class="architecture-figure">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Monolith diagram">
<img src="../../diagrams/monolith-structure.svg" width="800" height="240" alt="A browser sends HTTP requests to one Spring PetClinic instance containing visit booking and the vet directory. The application accesses a separate PostgreSQL database." />
</div>
<figcaption>Visit booking and the vet directory run in the same application instance and are released together. Arrows show HTTP requests and database access at runtime. Own diagram based on Spring PetClinic. <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-2">[2]</a></sup></figcaption>
</figure>

Having a separate database is perfectly compatible with a monolithic architecture. What matters in this example is that the application itself is deployed as a single unit.

## How the application records a visit

To understand what happens inside the application, let’s follow a booking from the moment the receptionist submits the form.

In the original Spring PetClinic application, a class called `VisitController` receives the request. Before the visit can be saved, the application needs to identify the selected owner and pet, check the submitted information and update the corresponding records. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

### Identifying the owner and the pet

When the receptionist submits the form, Spring MVC routes the browser’s request to `VisitController`. Before the controller processes the form, Spring MVC calls `loadPetWithVisit()` with the owner and pet IDs from the booking URL.

Using these identifiers, the controller first retrieves the owner record and then looks for the selected pet among that owner’s pets. This ensures that the booking refers to a pet associated with the selected owner. <sup><a href="#ref-2">[2]</a></sup>

<p class="code-source"><span><strong>VisitController.java</strong><small>Original Spring PetClinic · Lines 66–74</small></span><a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L66-L74" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitController.java lines 66 to 74 (opens in a new tab)">View on GitHub</a></p>

```java
Optional<Owner> optionalOwner = owners.findById(ownerId);
Owner owner = optionalOwner.orElseThrow(() -> new IllegalArgumentException(
        "Owner not found with id: " + ownerId + ". Please ensure the ID is correct "));

Pet pet = owner.getPet(petId);
if (pet == null) {
    throw new IllegalArgumentException(
            "Pet with id " + petId + " not found for owner with id " + ownerId + ".");
}
```

<figure class="booking-path">
  <ol>
    <li><strong>Load the records</strong><code>OwnerRepository.findById()</code> → <code>Owner.getPet()</code></li>
    <li><strong>Bind the form</strong>Spring MVC fills in the date and description on the new <code>Visit</code>.</li>
    <li><strong>Decide</strong><code>VisitController.processNewVisitForm()</code> checks the date. Errors send the receptionist back to the form.</li>
    <li><strong>Save on success</strong><code>Owner.addVisit()</code> → <code>OwnerRepository.save()</code></li>
  </ol>
  <figcaption>Original booking sequence. <sup><a href="#ref-2">[2]</a></sup> Even a request for today reaches the owner lookup before the date check.</figcaption>
</figure>

### Validating and saving the visit

Once the application has identified the owner and the pet, it can process the information submitted through the form. Suppose the receptionist tries to book a visit for today. The application requires any date entered on the form to be in the future.

As you read through the following code, try to identify where the controller checks the date and what prevents an invalid visit from being saved.

<p class="code-source"><span><strong>VisitController.java</strong><small>Original Spring PetClinic · Lines 100–109</small></span><a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L100-L109" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub: VisitController.java lines 100 to 109 (opens in a new tab)">View on GitHub</a></p>

```java
if (visit.getDate() != null && !visit.getDate().isAfter(LocalDate.now())) {
    result.rejectValue("date", "typeMismatch.visitDate");
}

if (result.hasErrors()) {
    return "pets/createOrUpdateVisitForm";
}

owner.addVisit(petId, visit);
this.owners.save(owner);
```

If the receptionist selects today’s date, the `isAfter()` method returns `false`. The controller registers a validation error and returns the booking form before reaching the `save()` method.

If the date is valid and no other errors are present, the controller adds the visit to the selected pet and saves the updated owner record.

Notice that the first condition only checks the date when a value is present. We’ll examine [what happens when the date is missing](../architecture-comparison/#following-the-same-booking-through-the-code) in the architecture comparison chapter.

From a system architecture perspective, both the date check and the call to the repository take place within the same application. Moving the date check into a different Java class would change the internal organisation of the code, but the architecture diagram above would remain the same.

<a id="what-one-release-boundary-means"></a>

## What does a single deployment mean in practice?

Deploying an application as a single unit affects more than just the release process. It also influences how the application handles increasing demand and what happens when part of the infrastructure fails.

### Releasing new features

The expected visit duration from our earlier example would also be useful on the owner’s page. Since both features belong to the same application, the developers can introduce the new field and display its value on the owner’s page in a single release.

However, if another team is still working on changes to the vet directory, the developers need to coordinate which changes are included in that release. <sup><a href="#ref-1">[1]</a></sup>

### Scaling the application

Suppose the number of bookings increases significantly, while the number of people looking up vets remains the same. To handle the additional requests, the clinic could run multiple instances of the application and distribute the requests between them. This approach is known as **horizontal scaling**. <sup><a href="#ref-1">[1]</a></sup>

Since each instance contains the entire application, the clinic also runs additional copies of the vet directory, even though its workload has remained unchanged.

Both instances need access to the same booking records. Because PostgreSQL runs separately from the application, both instances can connect to the same database. In the default setup, each instance runs its own H2 database in memory, so a visit saved by one instance is invisible to the other. <sup><a href="#ref-3">[3]</a></sup>

### Handling application failures

Running multiple instances also changes what happens when one of them becomes unavailable. With a single instance, a failure would prevent receptionists from accessing both the booking functionality and the vet directory.

If two instances share the same PostgreSQL database and one of them fails, the remaining instance can continue handling requests, provided that the requests are redirected to it and the database remains available.

## When is a monolith a good choice?

A monolith can be a particularly useful starting point when developing a new application. Early in a project, the development team may still be learning which features belong together and which parts of the software are likely to change independently. <sup><a href="#ref-4">[4]</a></sup>

Keeping these features within one application makes it easier to adjust their boundaries as the team gains a better understanding of the problem. Moving a responsibility between two parts of the same application can be considerably simpler than moving it between independently deployed services.

For the veterinary clinic, the decision depends on the problems the developers are trying to solve. If booking improvements regularly have to wait for unrelated changes to the vet directory, independent deployments may be worth considering. <sup><a href="#ref-1">[1]</a></sup>

If the release schedule works well but changes to one feature frequently affect another, the team may benefit from defining clearer boundaries within the existing application. This brings us to the [modular monolith](../modular-monolith/).

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," martinfowler.com, 25 March 2014, introduction and sections "Componentization via Services" and "Design for failure." Accessed 17 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic" target="_blank" rel="noopener noreferrer">source folder</a> with the packages `owner`, `vet`, `system` and `model`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/pom.xml" target="_blank" rel="noopener noreferrer">pom.xml</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">VisitController.java</a> for date validation and saving. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-3"></a>
**[3]** Spring Projects contributors, *Spring PetClinic*, repository `spring-projects/spring-petclinic`, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, README sections on <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L14-L36" target="_blank" rel="noopener noreferrer">running the application locally</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L43-L56" target="_blank" rel="noopener noreferrer">building and running the container image</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L62-L70" target="_blank" rel="noopener noreferrer">database configuration</a>. Accessed 15 December 2026.

<a id="ref-4"></a>
**[4]** Martin Fowler, "[Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)," martinfowler.com, 3 June 2015. Accessed 17 November 2026.
