# Hotel Front Desk – Room Reservation System

## Overview

The Hotel Front Desk is a web-based hotel room reservation and management system developed for the SE-07 assessment – Hospitality Room Reservation and Check-In.

The system provides a simple way for hotel staff to manage room details, handle reservations, check guests in and out, process cancellations, and view reports.

It includes separate access for Reception and Manager roles, with permissions based on their responsibilities.

All names, email addresses, and phone numbers used in this project are fictional and provided for demonstration purposes only.

## Project Structure

The project is divided into the following main folders:

| Folder          | Description                                                                     |
| --------------- | ------------------------------------------------------------------------------- |
| `frontend/`     | Next.js frontend application styled with Tailwind CSS.                          |
| `backend/`      | NestJS API responsible for business logic, authentication, and data management. |
| `backend/db/`   | Database migrations and sample seed data.                                       |
| `backend/test/` | Backend API tests.                                                              |
| `docs/`         | Project documentation, including design and testing documents.                  |

### Documentation

The `docs/` folder contains the supporting documentation for this project:

- **Design Document:** Includes the Entity Relationship (ER) diagram, booking state diagram, permission matrix, and room availability query.
- **API Document:** Provides details of the available API endpoints, including example requests and responses.
- **Testing Document:** Contains testing results, acceptance test outcomes, requirement-to-test mapping, and occupancy reconciliation details.

The ER diagram and testing results are included in the documentation folder for reference.

## Getting Started

### Prerequisites

Before running the project, make sure you have installed:

- Node.js 22 or 24
- Git
- Docker Desktop (make sure it is running)

The following instructions are for Windows Command Prompt. If you are using macOS or Linux, use `cp` instead of `copy` when copying files.

### 1. Configure Environment Variables

From the main project folder, run:

```bat
copy .env.example .env
```

Open the newly created `.env` file and replace both `change_me` values with your own values.

To generate a secure random value for `JWT_SECRET`, run:

```bat
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into the `JWT_SECRET` field in your `.env` file.

### 2. Start the Database

From the main project folder, run:

```bat
docker compose up -d --wait
```

This starts the PostgreSQL database using Docker.

### 3. Install and Start the Backend

Open a terminal in the project folder and run:

```bat
cd backend
npm ci
npm run db:migrate
npm run db:seed
npm run start:dev
```

This installs the backend dependencies, applies the database migrations, inserts the sample data, and starts the NestJS API.

### 4. Install and Start the Frontend

Open a second Command Prompt window from the main project folder and run:

```bat
cd frontend
npm ci
npm run dev
```

Once both applications are running, open the following address in your browser:

- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:4000](http://localhost:4000)

## Sample Login Credentials

The system provides two sample accounts for testing the different user roles.

| Role      | Username    | Password       |
| --------- | ----------- | -------------- |
| Reception | `reception` | `reception123` |
| Manager   | `manager`   | `manager123`   |

Each browser tab maintains its own login session. This makes it possible to test the system using two different receptionist or manager sessions in separate tabs.

## Resetting the Demo Data

If you want to restore the original sample data, open a terminal inside the `backend/` folder and run:

```bat
npm run db:seed
```

**Note:** This operation resets the data and restores the sample records. Any existing demo data will be deleted.

## Running the Tests

Make sure the PostgreSQL database is running before executing the tests.

From the `backend/` folder, run:

```bat
npm test
```

The tests use a separate database named `hotel_booking_test`. This keeps the testing process independent of the main demo database, so the sample data used by the application will not be affected.

The testing document in the `docs/` folder contains the test results and additional details.

## Technology Stack and Versions

The following technologies were used to develop the application:

| Technology   | Version  |
| ------------ | -------- |
| Node.js      | 22 or 24 |
| PostgreSQL   | 17       |
| NestJS       | 12       |
| Next.js      | 16.5.3   |
| React        | 19.3.1   |
| Tailwind CSS | 4.3.3    |
| pg           | 8        |
| Vitest       | 5        |

The exact dependency versions are maintained in the `package-lock.json` files. Running `npm ci` installs the locked dependency versions.

## Assumptions and Design Decisions

Some details were not clearly defined in the assessment requirements. The following decisions were made during development:

- The Manager is responsible for managing rooms and room types, while Reception staff handle guest-related information.
- Both roles can access the booking list. However, occupancy reports and guest history are restricted to the Manager.
- The occupancy report displays two separate values:
  - **Occupied:** The number of guests who have checked in, including guests who have already checked out.
  - **Booked:** The number of confirmed bookings, including future reservations.
- Cancelled bookings are excluded from both occupancy calculations.
- Every new booking is automatically created with a Confirmed status. A draft booking status is not included.
- A room without bookings can be permanently deleted. A room with bookings, including old or cancelled ones, cannot be deleted because those bookings reference it. It can be marked as inactive instead.
- The system uses a single currency, as the assessment requirements do not specify a particular currency.

## Known Limitations

The following limitations were identified during development:

- Reception staff can check in guests before their scheduled arrival date because the requirements do not specify a restriction.
- The system allows bookings for past dates so that the assessment scenarios can be tested regardless of the current date.
- If a guest checks out earlier than planned, the room remains unavailable for new bookings until the original departure date.
- The booking form does not currently validate the number of guests against the room's maximum capacity.
- Login tokens are stored in `sessionStorage`. For a production application, using secure `httpOnly` cookies would be a better approach.
- There is currently no login attempt limit or functionality for creating new user accounts and changing passwords.
- The booking list does not include pagination, which could affect performance when handling a large number of bookings.
- Automated frontend tests have not been implemented. The frontend functionality was checked manually.

## AI Assistance

Claude was used as an AI assistance tool during development. Its support was used to help with implementation and problem-solving. The generated suggestions and code were reviewed and tested during development.
