# projektarbeit-microsite

Follow one Spring PetClinic booking from deployment choices to the Java code that checks the date. The Microservices and SCS examples are simulations. Layered, Clean/Hexagonal and Onion are runnable variants in the [PetClinic fork](https://github.com/guendeti/spring-petclinic#visit-booking-demo).

## Run locally

Use Node.js 22.22 or newer. Run `npm ci` and `npm run dev`, then open the printed URL under `/projektarbeit-microsite/`. For a production check run `npm run build` followed by `npm run preview`.

The site works without a Java server. To try the forms, start the fork separately and follow **Architecture comparison → Trying the variants yourself**. Code links point to the published examples. The additional local persistence and architecture tests require the matching local PetClinic working tree.
