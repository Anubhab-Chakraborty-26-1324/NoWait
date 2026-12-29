# NoWait

NoWait helps customers avoid waiting in long queues. It can be used in hospitals and in any other place that has a queue system.

This project was developed for **SWE BuildX 2026** (Problem Statement 2: QueueLess).

**Live application:** https://nowait-21k4.onrender.com/

## Problem Statement

Traditional queue systems often result in:

- Long and unpredictable waiting times
- Difficulty tracking the current queue
- Manual token management
- Inefficient handling of emergency and walk-in customers

## Our Solution

NoWait has separate portals for the manager, staff, and new and existing customers.

## Key Features

### Customers
- Registration with name, phone number, age and gender, and an automatic unique ID
- Login with unique ID and phone number
- Booking by department, date and session (09:00-12:00, 13:00-16:00, 17:00-20:00), with a fixed appointment time and token
- Rescheduling and cancellation
- Live position, token being served, estimated waiting time and a "your turn is near" message

### Staff
- Login with staff ID and password
- Check-in of booked customers and calling the next token
- Walk-in and emergency registration

### Manager
- Adding and removing departments, each with its own counter
- Setting the appointment length and staff password for each department

### Queue Rules
- Separate token series for each counter: booked (T), walk-in (W) and emergency (E)
- Emergency customers are called next, ahead of everyone waiting
- Pre-booked customers come before walk-ins
- Customers more than 5 minutes late move behind the on-time pre-booked customers of their session
- Bookings never checked in are marked as no-show after the session ends (when the staff queue is viewed)

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | PostgreSQL (Neon online) |
| API | REST |
| Libraries | pg, express-session, connect-pg-simple, bcrypt |
| Hosting | Render |
| Tools | Visual Studio Code, pgAdmin 4, GitHub |

## Architecture

```mermaid
flowchart LR
    U[Browser: customer, staff and manager pages] -->|HTTPS requests| S[Express server on Render]
    S -->|JSON responses| U
    S <-->|SQL queries| D[(PostgreSQL on Neon)]
```

Live queue updates work by the browser asking the server for new data every 5 seconds.

## Setup and Run Locally

Requirements: Node.js (20.6 or later) and PostgreSQL.

1. Download the repository and open its folder.
2. Run `npm install`.
3. Create a database named `queueless` and run `schema.sql` on it.
4. Create a `.env` file:

```
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD="your_database_password"
PGDATABASE=queueless
SESSION_SECRET=a_long_random_text
MANAGER_PASSWORD='your_manager_password'
```

5. Run `node --env-file=.env server.js`
6. Open `http://localhost:3000`

## How to Use

1. In the manager portal, log in using password "M@n@ger" and add departments. For now I have already added 10 departments.
2. The staff password for department 1 is "generalm" and for all other departments, it is the name of the department in small. You can change the passwords.
3. Register as a new user and book an appointment.
4. In the staff portal, log in with a department's staff ID, check in customers and call the next token.
5. As an existing user, log in to track, reschedule or cancel appointments.

## Limitations

Customer login uses only the ID and phone number. A future version could add OTP verification.

## AI Use Disclosure

I am a first-year Electrical Engineering undergraduate. Before this project, I knew HTML, some CSS and basic JavaScript. I used Claude AI as a learning partner. It wrote most of the code and suggested the software. The application idea and workflow requirements were decided by me, and I set up, tested and deployed the project.
