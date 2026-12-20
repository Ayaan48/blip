# Blip

A simple incident log for small teams.

I built this because when something breaks in a small team, everything about it ends up lost in a group chat: who noticed it, what was tried, and when it got fixed. A month later nobody remembers what actually caused it. With Blip, each incident gets its own page with a timeline and a root cause. It also shows which services break the most and how long they usually take to fix.

![Incident list](docs/incidents.png)

## What it does

- You report an incident against a service, with a severity and the time it started
- You post updates as things move along: investigating, identified, monitoring, resolved
- Once it's resolved, you write down the root cause. If the problem comes back, you can reopen it
- You can search by title and filter by status, severity and service. The filters stay in the URL, so you can share a filtered list
- The home page shows how many incidents are open, how many happened in the last 30 days and the average time to fix. The services page shows the same numbers per service
- The list shows 20 incidents a page. The page number stays in the URL with the filters, and changing a filter takes you back to page 1
- You can download any incident as a Markdown report, ready to paste into a postmortem doc or a ticket
- You can add, rename and remove services. Renaming keeps every incident linked, because incidents point to the service's id, not its name. I don't allow deleting a service that has incidents, so no incident is left pointing at nothing

| Incident | Report form |
| --- | --- |
| ![Incident page](docs/incident.png) | ![Validation on the report form](docs/validation.png) |

![Services](docs/services.png)

## Tech I used

- **MongoDB** with Mongoose
- **Express 5** on **Node.js**
- **React 19** with React Router, built with Vite
- **Vitest** and Supertest for the API tests, with an in-memory MongoDB so the tests never touch real data

## Running it

You need Node.js 22 or newer, and MongoDB. If you have Docker, the second command starts MongoDB for you.

```bash
npm install
docker run -d --name blip-mongo -p 27017:27017 mongo:8
npm run seed
npm run dev
```

Then open http://localhost:5173. `npm run seed` adds some sample data so the app isn't empty. You can skip it.

To use a different database, like MongoDB Atlas, copy `server/.env.example` to `server/.env` and change `MONGO_URI`.

To run the production build, where Express serves everything on http://localhost:5000:

```bash
npm run build
npm start
```

## How it's built

```
React (client)  →  /api  →  Express routes  →  Mongoose models  →  MongoDB
```

```
client/src
  pages/        one file per screen
  components/   forms, timeline, list rows
  api.js        fetch wrapper that turns API errors into Error objects
  useFetch.js   loads data for a page
server/src
  models/       schemas and validation
  routes/       incidents, services, stats
  middleware/   error handling
server/tests    API tests
```

There are two collections. `services` just holds a name and an owner. `incidents` points to a service and keeps its updates in an embedded array. I chose to embed the updates because they're only ever shown together with their incident, so one read gets the whole timeline, and adding an update is a single `$push`.

### What happens when someone posts an update

1. `UpdateForm` sends the status, message and name to `POST /api/incidents/:id/updates`. The form is locked while it saves, so nothing can change halfway.
2. Express parses the JSON. If there's no body, it returns a 400 straight away.
3. The route loads the incident and returns a 404 if it doesn't exist. If the incident is resolved, the only update allowed is moving it back to investigating (a reopen). Anything else gets a 409.
4. `addUpdate` on the model pushes the update, sets the new status, and sets or clears `resolvedAt`.
5. `save()` runs the schema validation. If it passes, Mongoose saves it as one update to the document.
6. The full incident comes back, and the page re-renders with the new entry on the timeline.

### Validation and errors

All the validation lives in the Mongoose schemas, so the rules are in one place. One error handler turns every failure into the same shape:

```json
{ "error": "Title is required", "fields": { "title": "Title is required" } }
```

The forms read `fields` and show each message under the right input. Errors that aren't about a field, like a 404 or 409, are shown as one message at the top.

## API

| Method | Path | |
| --- | --- | --- |
| GET | `/api/incidents` | List, 20 per page. Accepts `status` (or `open`), `severity`, `service`, `q`, `page`, `limit` (up to 100). Returns `{ incidents, total, page, pages }` |
| POST | `/api/incidents` | Report an incident |
| GET | `/api/incidents/:id` | One incident with its timeline |
| GET | `/api/incidents/:id/report` | Download the incident as a Markdown report |
| PATCH | `/api/incidents/:id` | Edit title, severity or root cause |
| POST | `/api/incidents/:id/updates` | Post an update and change the status |
| DELETE | `/api/incidents/:id` | Delete |
| GET | `/api/services` | List with open incident counts |
| POST | `/api/services` | Add |
| PATCH | `/api/services/:id` | Edit name or owner |
| DELETE | `/api/services/:id` | Delete, if it has no incidents |
| GET | `/api/stats` | Totals and average time to fix |

I use 400 for bad input, 404 for missing records and 409 for conflicts, such as a duplicate service name or updating a resolved incident.

## Tests

```bash
npm test
```

The tests cover reporting incidents, validation, the status rules (including reopening), filters and search, pagination, the Markdown report, adding, editing and deleting services, bad ids, broken JSON and the stats numbers. The first run downloads a MongoDB binary, so it takes longer.

## Known limitations

Things I know about but didn't get to:


- There is no login. Anyone who can open the app can edit it, and the author name is whatever you type
- Pages don't update live. Refresh to see changes made by someone else
- If an incident is reopened, its time to fix covers the whole period from the first start to the last fix
- If two people post an update at exactly the same moment, both updates are saved, but the incident's status ends up as whichever save finished last

## AI development experience

TODO
