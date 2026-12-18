---
layout: ../../layouts/ChapterLayout.astro
title: 'Monolith'
description: "Explore how the Spring PetClinic application combines booking and the vet directory in one deployment."
---

Imagine that the receptionists at the pet clinic would like to record how long they expect each visit to take. To support this, the developers add a new field to the booking form.

Although the change only affects visit bookings, the developers have to deploy a new version of the entire application, including the unchanged vet directory. Why is that?

Well, the original Spring PetClinic application is an example of a **monolith**, an architecture in which the different features of an application are packaged and deployed as a single unit. <sup><a href="#ref-1">[1]</a></sup> This means that even if the developers only change one feature, they still need to release a new version of the application as a whole.

## TL;DR

A monolith combines multiple features in a single deployable application. This can simplify communication between features, but even a change to one feature requires deploying a new version of the application as a whole. If the clinic needs additional application instances to handle more bookings, each instance also includes the vet directory and the other features.

## The Spring PetClinic application as a monolith

Let’s take a closer look at how the original Spring PetClinic application is organised. In Java, packages are used to group related classes and interfaces. The code responsible for owners, pets and visits is grouped in the `owner` package, while the `vet` package contains the functionality related to the vet directory. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

Although the code is organised into separate packages, the build process combines the entire application into a single executable Java archive (JAR file). This is the file that the clinic deploys and runs. <sup><a href="#ref-3">[3]</a></sup>

In <a href="#monolith-deployment" data-caption-ref>the deployment diagram</a>, you can follow the requests from the browser to the application. Regardless of whether a receptionist wants to book a visit or look up a vet, the request is handled by the same application. As you can see, the application stores and retrieves the clinic’s records using a separate PostgreSQL database in this configuration. <sup><a href="#ref-3">[3]</a></sup>

<figure class="architecture-figure" id="monolith-deployment">
<div class="diagram-scroll surface" tabindex="0" role="region" aria-label="Monolith diagram">
<img src="../../diagrams/monolith-structure.svg" width="800" height="240" alt="A browser sends HTTP requests to one Spring PetClinic instance containing visit booking and the vet directory. The application accesses a separate PostgreSQL database." />
</div>
<figcaption>Visit booking and the vet directory run in the same application instance and are released together. Arrows show HTTP requests and database access at runtime. <sup><a href="#ref-3">[3]</a></sup> <sup><a href="#ref-2">[2]</a></sup></figcaption>
</figure>

Having a separate database is perfectly compatible with a monolithic architecture. The important point here is that the application itself is deployed as a single unit.

## How the application records a visit

To understand what happens inside the application, let’s follow a booking for Leo the cat, starting from the moment the receptionist submits the form.

In the original Spring PetClinic application, a class called `VisitController` receives the request. Before the visit can be saved, the application needs to identify the selected owner and pet, check the submitted information and update the corresponding records. <sup><a href="#ref-2">[2]</a></sup> <sup><a href="#ref-3">[3]</a></sup>

### Identifying the owner and the pet

When the receptionist submits the form, Spring MVC, the web framework used by the application, routes the browser’s request to `VisitController`. Before the controller processes the form, Spring MVC calls `loadPetWithVisit()` with the owner and pet IDs from the booking URL.

Using these IDs, the controller first retrieves the owner record and then looks for the selected pet among the specified owner’s pets. This ensures that the booking refers to a pet associated with the selected owner. <sup><a href="#ref-2">[2]</a></sup>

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

### Validating and saving the visit

Once the application has identified the owner and the pet, it can process the information submitted through the form. But what happens if the receptionist tries to book a visit for today?

As we can see in the code below, the controller checks whether the supplied date is later than today. If the receptionist selects today or a date in the past, the controller adds an error to the date field and displays the form again.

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

If the receptionist selects today’s date, the `isAfter()` method returns `false`. The controller registers a validation error and returns the booking form before reaching the `save()` method. If the date is valid and no other errors are present, the controller adds the visit to the selected pet and saves the updated owner record.

Notice that the first condition only checks the date when a value is present. We’ll examine [what happens when the date is missing](../architecture-comparison/#following-the-same-booking-through-the-code) in the architecture comparison chapter.

<figure class="booking-path" id="original-booking-sequence">
  <ol>
    <li><strong>Load the records</strong><code>OwnerRepository.findById()</code> → <code>Owner.getPet()</code></li>
    <li><strong>Bind the form</strong>Spring MVC fills in the date and description on the new <code>Visit</code>.</li>
    <li><strong>Decide</strong><code>VisitController.processNewVisitForm()</code> checks the date. Errors send the receptionist back to the form.</li>
    <li><strong>Save on success</strong><code>Owner.addVisit()</code> → <code>OwnerRepository.save()</code></li>
  </ol>
  <figcaption>The original booking sequence in the Spring PetClinic application. Even if the receptionist selects today’s date, the application retrieves the owner record before checking the date. <sup><a href="#ref-2">[2]</a></sup></figcaption>
</figure>

From a system architecture perspective, both the date check and the call to the repository take place within the same application. Moving the date check into a different Java class would change the internal organisation of the code, but <a href="#monolith-deployment" data-caption-ref>the deployment diagram</a> would remain the same.

<a id="what-one-release-boundary-means"></a>

## What does a single deployment mean in practice?

Deploying an application as a single unit affects more than just the release process. It also influences how the application handles increasing demand and what happens when part of the infrastructure fails.

### Releasing new features

Remember the example at the beginning of this chapter, where the receptionists wanted to record how long they expect each visit to take? In that example, the developers added a new field to the booking form. Additionally, this information could be useful on the owner’s page. Since, in a monolith, both features are part of the same deployable unit, the developers can make changes to both the booking form and the owner’s page and deploy them together in a single release.

This can be convenient when a new feature requires changes to several parts of the application. However, if another team is simultaneously working on changes to the vet directory, the developers need to coordinate which changes are included in that release. <sup><a href="#ref-1">[1]</a></sup>

### Scaling the application

Suppose the clinic receives significantly more visit bookings than usual, but the demand for other features, such as the vet directory, remains unchanged. To handle the additional requests, the clinic could run multiple instances of the application and distribute the incoming requests between them. This approach is known as **horizontal scaling**, and it allows the application to handle more requests at the same time. <sup><a href="#ref-1">[1]</a></sup>

Since each instance contains the entire application, the clinic also runs additional copies of the vet directory, even though its workload has remained unchanged. This can lead to inefficient use of resources, as individual features cannot be scaled independently.

When running multiple instances of the application, we also need to ensure that they all have access to the same data. Otherwise, a visit booked through one instance might not be visible when accessing another. To avoid this problem, all instances can connect to a shared PostgreSQL database. <sup><a href="#ref-3">[3]</a></sup>

### Handling application failures

Running multiple instances of the application can also improve its availability. If the clinic only runs a single instance and it fails, the receptionists can neither book visits nor access the vet directory. With multiple instances, incoming requests can be redirected, allowing the receptionists to continue using the application.

Of course, this only works as long as the shared database remains available. Otherwise, none of the instances can retrieve the owner records needed to book a visit.

## When is a monolith a good choice?

A monolith can be a particularly useful starting point when developing a new application. Early in a project, the development team may still be learning which features belong together and which parts of the software are likely to change independently. <sup><a href="#ref-4">[4]</a></sup>

Keeping these features within one application gives the developers more flexibility to reorganise the code as they gain a better understanding of the problem. Moving a responsibility from one part of the application to another can be considerably simpler than moving it between independently deployed services.

In the context of the Spring PetClinic application, the choice, of course, depends on the problems the developers are trying to solve. If new booking features are ready to be released but are regularly delayed because the developers are still working on the vet directory, it may make sense to deploy these features independently. <sup><a href="#ref-1">[1]</a></sup>

But what if independent deployments are not necessary and the developers simply want to reduce dependencies between features? In this case, the system’s functionality can be organised into clearly defined modules while still being deployed as a single application. This brings us to the [modular monolith](../modular-monolith/).

## References

<a id="ref-1"></a>
**[1]** James Lewis and Martin Fowler, "[Microservices](https://martinfowler.com/articles/microservices.html)," 25 March 2014, introduction and sections "Componentization via Services" and "Design for failure." Accessed 17 November 2026.

<a id="ref-2"></a>
**[2]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, <a href="https://github.com/spring-projects/spring-petclinic/tree/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic" target="_blank" rel="noopener noreferrer">source folder</a> with the packages `owner`, `vet`, `system` and `model`, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/pom.xml" target="_blank" rel="noopener noreferrer">pom.xml</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/src/main/java/org/springframework/samples/petclinic/owner/VisitController.java#L95-L109" target="_blank" rel="noopener noreferrer">VisitController.java</a> for date validation and saving. Accessed 15 December 2026. VisitController.java, copyright 2012–2025 the original authors. [Apache License 2.0](../../apache-2.0.txt).

<a id="ref-3"></a>
**[3]** Spring Projects contributors, *Spring PetClinic*, commit `3be767b4d6ebde5e331302c546d31a3e6884737c`, README sections on <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L14-L36" target="_blank" rel="noopener noreferrer">running the application locally</a>, <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L43-L56" target="_blank" rel="noopener noreferrer">building and running the container image</a> and <a href="https://github.com/spring-projects/spring-petclinic/blob/3be767b4d6ebde5e331302c546d31a3e6884737c/README.md#L62-L70" target="_blank" rel="noopener noreferrer">database configuration</a>. Accessed 15 December 2026.

<a id="ref-4"></a>
**[4]** Martin Fowler, "[Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)," 3 June 2015. Accessed 17 November 2026.
