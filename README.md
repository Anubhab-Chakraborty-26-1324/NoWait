# NoWait
An application designed to relieve customers from the hassle of waiting in long queues. This application can be used not only for hospitals but also in other fields which have the queue system. 
This project has been developed as a part of **SWE BuildX 2026**

## Problem Statement
Traditional queue management systems often result in:
- Long and unpredictable waiting times.
- Difficulty tracking the current queue.
- Manual token management.
- Inefficient handling of emergency and walk-in customers.

NoWait aims to address these problems through a digital appointment and queue management platform.

## Our Solution
NoWait has interfaces for manager, staff, existing and new customers.
Manager logs in using password "M@n@ger" and can add departments and as he does so he keeps on generating staff ids for each department and also sets their passwords.
He can remove or add new departments too.
New customers can register using name, phone number, age, gender. As soon as they register, they get a unique id and they can proceed to book appointments.
Existing customers can enter using unique id and phone number to book new appointments, track live position in queue, cancel/reschedule appointment.
Staff for each department can login using respective password and check-in booked customers when they arrive, update queue, add walk-in customers and handle emergency customers. 

## Key Features

### New User Portal
- New customer registration.
- Automatic unique ID generation.
- Online appointment booking.
- Department selection.
- Automatic digital token generation on day of appointment.
- Live queue tracking.
- Estimated waiting time.

### Staff Portal
- Secure staff login.
- On-the-spot customer registration.
- Walk-in customer management.
- Emergency user handling.
- Customer absence management.
- Queue updatation.

### Smart Queue Management
- Sequential token generation.
- Separate token sequences for individual departments and categories of customers.
- Automatic appointment acceptance.
- Estimated service duration for each department.
- Pre-booked customers receive priority over walk-in patients.
- Emergency users receive immediate priority.
- Late-arriving pre-booked customers are moved to the end of the pre-booked queue.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS |
| Programming Language | JavaScript |
| Database | PostgreSQL |
| API Architecture | REST API |
| Database Management | pgAdmin 4 |
| Code Editor | Visual Studio Code |
| Version Control | Git and GitHub |
Node.js was also used.

## Project Link
-The link to the working web application is https://nowait-21k4.onrender.com/

## Steps to Run
1. Enter the manager portal using password "M@n@ger".
2. You can add, delete departments here and create passwords for staff portals of each department.
3. Go to the new user portal, register and book appointment for a particular date and time. You may make multiple bookings for various users. 
4. Login to the staff portal and login to a particular department to manage their queues.
5. Existing users can book new appointments and also track current and past appointments.



