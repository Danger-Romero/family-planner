# family-planner

A web app for organising a family’s tasks and events, built with React, JavaScript, Vite and Material UI. Accounts and data are stored in Back4App using Parse.

The app includes:

- **My Day:** a personal overview of tasks and upcoming events.
- **Calendar:** tasks and events organised by date and family member.
- **All tasks:** a task list with filters for family members.
- **Family:** manage members, including people without their own account.
- **Wall display:** an overview for a shared screen.

Tasks and events can be assigned to family members. Private items show
their details only to their creator; other members see a private task
or busy time slot.

## Use the deployed app

Open https://danger-romero.github.io/family-planner/ in your browser

Log in or create an account, then follow the Getting-started instructions below.

Usernames and passwords for test-accounts are provided in the report.

## Run locally
1. From the repository root, install the dependencies:

   ```sh
   cd family-planner
   npm ci
   ```
2. Copy `.env.example` to `.env.local` inside `family-planner/`. Copy the server URL, Application ID and JavaScript key from the project report into .env.local, using .env.example as a template.
3. Start the development server:

   ```sh
   npm run dev
   ```
   Open the URL printed in the terminal. 

## Getting started

1. Sign up and create a family.
2. To add another account, that person must sign up first. An adult can
   then add them on the **Family** page using their exact username.
   The added person should refresh their page.
3. On **My Day**, use **+** to create a task or event. Select the people
   involved and assign their roles.
4. Open an existing task or event to edit or delete it. Tick a task’s
   checkbox to mark it complete.

Refresh or revisit My Day, Calendar or All tasks to see changes made
by other users.

