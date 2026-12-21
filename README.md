# Blip

A small incident log for small teams.

The idea came from watching how outages get handled in small teams. Someone posts "is checkout down?" in the group chat, five people reply, it gets fixed, and two weeks later nobody can tell you what actually broke or how long it was down. Blip gives every incident its own page: a timeline of what happened, who posted what, and a root cause once it's sorted. Over time it also tells you which services break the most and how long they take to fix.

![Incident list](docs/incidents.png)

## Features

- Report an incident against a service, with a severity and when it started
- Post updates as it moves along: investigating, identified, monitoring, resolved
- Write up the root cause once it's fixed. If it comes back, reopen it instead of making a new one
- Search by title and filter by status, severity and service. Filters live in the URL, so you can send someone a filtered list
- The list is paginated, 20 to a page. The page is in the URL too, and changing a filter jumps back to page 1 so you never land on an empty page
- Download any incident as a Markdown file. I picked Markdown because that's what you'd paste into a postmortem doc, a GitHub issue or Notion anyway
- Add, rename and delete services. Incidents store the service's id, not its name, so renaming doesn't break anything. You can't delete a service that still has incidents, because then those incidents would point at nothing
- The home page shows open incidents, how many happened in the last 30 days and the average time to fix. The services page breaks the same numbers down per service

| Incident | Report form |
| --- | --- |
| ![Incident page](docs/incident.png) | ![Validation on the report form](docs/validation.png) |

![Services](docs/services.png)

## Stack

- **MongoDB** + Mongoose
- **Express 5** on **Node.js**
- **React 19** + React Router, built with Vite
- **Vitest** + Supertest for API tests, running against an in-memory MongoDB so tests never touch real data

## Running it locally

You'll need Node.js 22+ and MongoDB. If you have Docker, the second line sets up MongoDB for you.

```bash
npm install
docker run -d --name blip-mongo -p 27017:27017 mongo:8
npm run seed
npm run dev
```

Open http://localhost:5173. `npm run seed` fills in a few services and incidents so you're not looking at an empty screen; skip it if you want to start clean.

To point it at another database (Atlas, for example), copy `server/.env.example` to `server/.env` and change `MONGO_URI`.

Production build, with Express serving everything on http://localhost:5000:

```bash
npm run build
npm start
```

## How it's put together

```
React (client)  →  /api  →  Express routes  →  Mongoose models  →  MongoDB
```

```
client/src
  pages/        one file per screen
  components/   forms, timeline, list rows
  api.js        fetch wrapper, turns API errors into Error objects
  useFetch.js   loads data for a page
server/src
  models/       schemas and validation
  routes/       incidents, services, stats
  middleware/   error handling
  report.js     builds the Markdown report
server/tests    API tests
```

There are only two collections. `services` is just a name and an owner. `incidents` points at a service and keeps its updates in an embedded array. I went with embedding because updates are never shown without their incident, so one read gets the whole timeline and adding an update is a single `$push`.

### What happens when someone posts an update

1. `UpdateForm` sends the status, message and name to `POST /api/incidents/:id/updates`. The form locks while it saves so you can't change it halfway through.
2. Express parses the JSON. No body means a 400 right away.
3. The route loads the incident, or returns a 404. If the incident is already resolved, the only thing you're allowed to do is move it back to investigating (a reopen). Anything else gets a 409.
4. `addUpdate` on the model pushes the update, sets the new status, and sets or clears `resolvedAt`.
5. `save()` runs the schema validation, and if it passes Mongoose writes it as one update.
6. The full incident comes back and the page re-renders with the new entry on the timeline.

### Validation and errors

All the validation rules are in the Mongoose schemas, so there's one place to look. A single error handler turns every failure into the same shape:

```json
{ "error": "Title is required", "fields": { "title": "Title is required" } }
```

Forms read `fields` and put each message under the right input. Anything that isn't about a field, like a 404 or 409, shows up as one message at the top.

### Pagination

I used `skip` and `limit` with a `total` count. Cursor pagination is better for huge, fast-moving lists, but an incident log for a small team will have hundreds of rows, not millions, and page numbers are easier to share in a URL. The sort is `startedAt` then `_id`, so two incidents that started at the same moment can't swap places between pages.

## API

| Method | Path | |
| --- | --- | --- |
| GET | `/api/incidents` | List, 20 per page. Takes `status` (or `open`), `severity`, `service`, `q`, `page` and `limit` (max 100). Returns `{ incidents, total, page, pages }` |
| POST | `/api/incidents` | Report an incident |
| GET | `/api/incidents/:id` | One incident with its timeline |
| GET | `/api/incidents/:id/report` | Download it as Markdown |
| PATCH | `/api/incidents/:id` | Edit title, severity or root cause |
| POST | `/api/incidents/:id/updates` | Post an update and change the status |
| DELETE | `/api/incidents/:id` | Delete |
| GET | `/api/services` | List, with open incident counts |
| POST | `/api/services` | Add |
| PATCH | `/api/services/:id` | Edit name or owner |
| DELETE | `/api/services/:id` | Delete, only if it has no incidents |
| GET | `/api/stats` | Totals and average time to fix |

Status codes: 400 for bad input, 404 when something doesn't exist, 409 for conflicts like a duplicate service name or updating a resolved incident.

## Tests

```bash
npm test
```

37 tests across incidents, services and stats: reporting and validation, the status rules including reopening, filters and search, pagination edge cases, the Markdown report, adding/editing/deleting services, bad ids, broken JSON and the stats maths. The first run downloads a MongoDB binary, so give it a minute.

## Known limitations

Stuff I know about but didn't get to:

- No login. Anyone who can open the app can edit anything, and the author name is whatever you type
- Pages don't update live; you have to refresh to see someone else's changes
- If an incident gets reopened, its time to fix runs from the very first start to the final fix, including the gap where it was resolved
- If two people post an update at the exact same moment, both updates are saved, but the status ends up as whichever save finished last
- If you type a page number past the end into the URL, you get an empty page that says "Page 9 of 3". There's a link back to page 1, but the server could clamp it instead
- The report's "Download" link doesn't check the response, so if the incident was deleted in another tab you'd download the error message as a `.md` file
- Report text isn't escaped, so Markdown or HTML typed into a title or update shows up as-is wherever you paste the report

## Using Code0

I used the Code0 VS Code extension while building Blip, mostly to understand and double-check code rather than to write it. I added the repo with *Code Zero: Add a Repository*, it indexed in about 15 seconds, and I worked from the Chat, Functions and Graph tabs. These are the four things I actually used it for.

### 1. Tracing an update from the form to MongoDB

**What I wanted:** before writing the "What happens when someone posts an update" section above, I wanted to be sure I understood the whole path and wasn't missing a step.

**How Code0 helped:** I asked it to trace a posted update from `UpdateForm.jsx` to MongoDB. In about 25 seconds it walked through `api.js`, the Vite proxy, the JSON body check in `app.js`, the route's 404 and 409 checks, `addUpdate` and the single `$push`, with file and line numbers for each step.

**What I checked:** I opened every line it cited. All of them were right, and it lined up with what I'd written, so the walkthrough in this README is the one I verified.

### 2. A friendlier error for a bad status, plus a test

**What I wanted:** posting an update with a made-up status gave Mongoose's default error message, while a bad severity gave a clean "Unknown severity". I wanted them to match.

**How Code0 helped:** it added `Unknown status` as the enum message on the update's status, and also on the incident's own status. It explained why the second one was needed: a bad status gets copied onto the incident too, so without it the form could still show the ugly message. It wrote the test "rejects a status it does not know" and ran the test file itself.

**What I checked:** I read the diff and the test. The test posts `status: 'exploded'` and expects a 400 with `fields.status` set to "Unknown status". It's still in the suite and everything passes.

### 3. Reviewing pagination, reports and service editing

**What I wanted:** a second pair of eyes on my biggest commit before calling it done.

**How Code0 helped:** it handed the review to its PR Reviewer agent, then combined that report with its own. It also withdrew one of its own findings after checking how Express 5 parses query strings, which I liked. The useful finds were small: going past the last page shows "Page 9 of 3", the download link doesn't check for errors, report text isn't escaped, `\r` slips through in messages, and very long titles make very long filenames.

**What I checked:** it called two things "major" bugs: a 500 when you PATCH a service with no body, and a 500 for a huge `page` number. I ran both against the API with curl and neither happened. The first returns a 400, because `app.js` already rejects requests with no JSON body (Code0 never opened that file). The second just returns an empty page. It also said at the end that neither agent had run the tests. So I kept the small findings and added them to the known limitations above, but I wouldn't take a "major" label from it without running the request myself.

### 4. Checking the architecture in Functions and Graph

**What I wanted:** to see whether Code0's picture of the app matched mine.

**How Code0 helped:** Functions found 5 features and "14 routes" in `server/src`. Graph drew routes, models, middleware, pages and components with the right arrows.

**What I checked:** I counted the routes with grep: 12 API routes, plus the health check and the catch-all that serves the React app, so 14 is right. It got some things wrong, though. It labelled the project "EXPRESS/FASTIFY" (there's no Fastify), put `seed.js` on the request path even though it's a separate script, and drew the client and server as two unconnected clusters, even though every page talks to the API.

### What I took away

Code0 was most useful for explaining code and for small changes it could test itself. Its explanations were accurate every time I checked. Its severity calls were not, so I verified those by running the code instead of trusting the label.
