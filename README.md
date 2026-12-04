# Golden Key Journey Companion

Build a premium, mobile-first luxury travel concierge web application called Golden Key Privé, powered by Golden Key Concierge, a luxury travel and destination management company based in Sint Maarten that serves clients worldwide.



The application must have two separate user roles: Administrator and Client.



Client Portal



- Personalized welcome dashboard with client name, destination, travel dates and trip countdown.

- Day-by-day interactive itinerary.

- Flight information and booking references.

- Accommodation details, photographs and check-in instructions.

- Excursion details, confirmations and meeting points.

- Rental car reservations, airport transfers and private chauffeur arrangements.

- Restaurant reservations.

- Travel documents and downloadable booking confirmations.

- Payment status, outstanding balances and external payment links.

- Direct WhatsApp contact with their personal concierge.

- Additional curated experiences that clients can request.

- Upcoming and past trips.



Administrator Portal



- Create and manage client accounts.

- Invite clients securely by email.

- Create, edit, duplicate and publish itineraries.

- Assign trips to individual clients or authorized travel groups.

- Upload accommodation photos, travel documents and booking confirmations.

- Manage reservations and payment statuses.

- Add transportation, excursions and dining reservations.

- Create reusable itinerary templates.

- Preview the client's itinerary before publishing.

- Manage a worldwide destination and experience catalog.



Design Requirements



Create a sophisticated, editorial luxury travel aesthetic with elegant typography, immersive destination photography, clean layouts and refined navigation.



Use the original Golden Key Concierge logo and its existing brand color palette. Do not default to black and gold branding.



The application must be responsive across iPhone, Android, tablets and desktop browsers. Structure it as an installable progressive web application where supported.



Technical Requirements



Use Lovable Cloud or Supabase for authentication, database management and private file storage. Implement secure role-based access and database-level row-level security so that clients can only access trips and documents explicitly assigned to them.



Use invitation-only client registration. Do not expose administrative permissions or private travel documents publicly.



Initially use external payment links rather than processing credit card payments directly.



Begin by creating the application architecture, navigation, authentication, database structure and dashboards using fictional demonstration clients and sample itineraries. Build functional features incrementally rather than creating static mockups.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://golden-key-journey-companion.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bde72190-29d3-4238-9bfc-6f3c04aa8de5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
