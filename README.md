# Ablation

A log for machine learning experiments: what you changed, what it scored, and whether
you could get the number back.

**Live app:** https://ablation-nerf.vercel.app/

**Demo video:** https://youtu.be/8EMzMeVCJ5A

**Slides:** https://docs.google.com/presentation/d/1AuBIiOLX8MCPSZWiGFMb2T9BPoF--pE_uIlEgB1Lvng/edit?usp=sharing

Sign in with one click on **Open the demo account** to see it populated, or register an
account, which starts empty. The credentials are `demo` / `ablation2026` if you would
rather type them.

## Authors

Mayank Tamakuwala and Varshith Sai Pothula

Built for [CS 5610 Web Development](https://northeastern.instructure.com/courses/261032),
Khoury College, Northeastern University, Fall 2026.

### Where Project 3 ends and Project 4 begins

Both projects live on `main` in this one repository. Project 4 continues the Project 3
codebase rather than sitting on its own branch, so the dividing line is here rather than
left to be worked out from dates:

|                        | Commit                                                  |
| ---------------------- | ------------------------------------------------------- |
| Last Project 3 commit  | `a2101fd` format the merged peer review fixes           |
| First Project 4 commit | `33cbad4` single package.json for the server and client |

`33cbad4` is the direct child of `a2101fd`, so the split is exact and nothing sits between
them. The project exactly as it stood at the end of Project 3:

```bash
git checkout a2101fd
```

Everything Project 4 added, most recent first:

```bash
git log --oneline 33cbad4~1..main
```

**Why the boundary is not the Project 3 deadline.** Application code for the Project 3
submission froze at `3482adf` on November 15, 2026, and `58935e9` two days later changed
only the README. The four commits after those are fixes contributed by a peer reviewer
during the Project 3 peer review round. They were written on November 23 and merged on
December 3, so they are Project 3 work that arrived after the deadline. That is why the
boundary is `a2101fd` and not `3482adf`.

Read the hashes rather than the timestamps. Several Project 4 commits were rebased before
merging, which left some author dates earlier than the dates of the commits they are built
on: `33cbad4` is authored 15:00 but committed 15:32, after its own parent.

## Objective

Training runs are cheap to start and almost impossible to reconstruct. Three weeks after
a result you have a number in a Slack thread, a checkpoint directory called `run_14_final`,
and no record of which of the six things you changed that afternoon actually produced it.
Weights and Biases solves this for teams who set it up in advance. Nobody solves it for the
person who is one week into a project and already lost.

Ablation is built around the field those tools treat as optional: the question. Every
experiment starts with something you are actually trying to find out, written in a sentence,
before any run exists. Runs then hang off that question, each one carrying the
hyperparameters it used and whether anyone managed to reproduce it. A catalog of 1,000
models pulled from the Hugging Face Hub means the base model is a real identifier you
picked from a list, not a string you typed from memory and spelled differently the second
time.

It is also a course project, so under the hood it is a demonstration of Node, Express and
the MongoDB driver behind a React client, with Passport handling sessions. No Mongoose, no
axios, no CORS middleware, no template engines.

## Screenshots

The experiment list, signed in as the demo account. Create sits first and at the left,
with search beside it, and the status chips and the dataset select on the row beneath. The
chips carry per status counts that stay accurate while you search, and the list pages
through 1,040 seeded records twenty at a time. Status is a control in the row, so moving an
experiment from planned to running never opens the form.

![The experiment list: a New experiment button and a search box, status filter chips carrying counts and a dataset select, then a dense ruled list of experiments, each row carrying a title, its research question, the model and dataset, a status dropdown and Edit and Delete](docs/screenshot.png)

The runs table. Reproduced is the second column so it reads down the page at a glance, and
every sortable column shows a neutral indicator before anything is sorted rather than
waiting for a hover.

![The runs table showing 1,100 runs with a Reproduced column of Yes and No, sort indicators on every numeric column, and Edit and Delete on each row](docs/screenshot-runs.png)

The same runs as a chart. Two panels over one shared learning rate axis, a slider that
scrubs through the points, a readout for the point it is on, and the numbers behind every
point as a table underneath.

![The chart view: mean accuracy and mean loss plotted against learning rate in two stacked panels, each line inside a shaded one standard deviation band, a crosshair on 1e-4, a scrub slider below, a readout reading 1e-4, 94 runs, 35 reproduced, accuracy 0.775 plus or minus 0.125, and a seven row table of the same figures](docs/screenshot-chart.png)

Creating an experiment. The base model field searches the seeded catalog and shows each
model's task and download count, so you pick an identifier rather than typing one.

![The new experiment form with the model picker open on a search for bert, listing matching models with their task and download count](docs/screenshot-form.png)

## What it does

Sign in, and you get your own experiments and your own runs. Nobody else's records are
reachable, and a request for a record belonging to another account returns 404 rather than
403, so the API cannot be used to find out which ids exist.

### Experiments

**Define an experiment** with a title, the research question you are trying to answer, the
dataset, a base model from the catalog, a status and optional notes. Only the question and
the base model are the interesting part. Everything else is bookkeeping.

**Work through the list.** Filter to one of four statuses (planned, running, concluded,
abandoned) using the chips, which carry live counts, and narrow to a single dataset with
the select beside them. Status was the only axis until Project 4, which the study found
too coarse: the question people asked was what kind of thing an experiment was, not what
state it was in. The dataset list is built from the account's own records, so it names
only datasets that are actually reachable. Search across title, question and dataset. Both narrow the same query, and the counts respect the search while ignoring the
status filter, because the chips are how you change status in the first place. Results page
twenty at a time.

**Change the status from the row.** The status is a `<select>` in the list itself, so moving
an experiment from planned to running is one interaction rather than opening the edit form,
changing one field and saving. The chip counts update with it. The study found people
opening the full form for this and then abandoning it, which is
[issue 5](docs/USABILITY-STUDY.md#issue-5-changing-status-requires-opening-the-full-edit-form).

**Edit in place.** The same form opens pre-filled against an existing record, so correcting
a dataset name does not mean retyping the question. The title and the question carry an
example and a one line rule above them, and a character count appears as the limit comes
into reach rather than sitting there from the first keystroke. Opening a **concluded**
experiment adds a note saying that changing the dataset or the model edits the record of
what already ran. It is a warning, not a lock: see
[What the study changed](#what-the-study-changed) for why.

**Page from either end.** The pagination bar is rendered above the list as well as below
it. The study found people scrolling to the bottom to page and back to the top to read, on
every page change. The two bars are separate navigation landmarks and say which is which,
so a screen reader does not meet the same name twice.

**Delete with a confirmation, or abandon instead.** The dialog counts the runs that will go
with the experiment before you confirm, and offers **Abandon instead** as a second action,
which keeps the record and its runs and marks it as no longer being pursued. One
participant declined to delete and set the status to abandoned instead, on the grounds that
"abandoned with a note is a finding, and a deleted row is not", so the non-destructive
option is now offered at the point of removal rather than left to be recalled. The dialog itself is a
native `<dialog>` opened with `showModal()`, which means the focus trap, the backdrop, the
inert background and the Escape key are the browser's behaviour rather than something
reimplemented in JavaScript.

### Runs

**Log a run** with its hyperparameters (learning rate, batch size, epochs, seed), what it
scored (accuracy, loss), how long it took, and whether the result was reproduced.

**Every run belongs to an experiment you already created.** The experiment field is an
autocomplete over your own experiments: type to narrow the list, choose one, and the run
stores that experiment's id. There is no way to type a name that does not exist. The base
model is the same idea one level down, checked against the catalog rather than against your
records.

**Sort and filter the table** by any of the numeric columns, filter to reproduced or not
reproduced, and search. Runs page twenty at a time like experiments do, and the same edit
and delete flow applies.

**Reproduced reads at a glance.** It is the second column, immediately after the run name,
and a reproduced run carries a filled badge while an unreproduced one stays as quiet text.
Only one of the two states is worth picking out of a long table, so only one of them is
given weight; both are still spelled out in words, so the badge is never the only signal.

**Read the same runs as a chart.** The runs section has two views, each with its own
URL: `/runs` is the table and `/runs/chart` plots mean accuracy and mean loss against
learning rate. The search box and the reproduced filter scope both, so switching views
keeps the slice you were looking at. The chart summarises every run that matches rather
than the twenty on the current page, which is the one thing the table cannot show you.

**The run also keeps the experiment's title alongside the id**, so the table renders without
a join. That copy is maintained rather than left to drift: renaming an experiment rewrites
the label on every run that points at it, and deleting an experiment deletes its runs. The
id is the fact, the title is a cache of it.

That reference is new in Project 4. Through Project 3 a run held a free text
`experimentLabel` and nothing tied it to a record, so a typo produced a run attached to an
experiment that did not exist. No participant raised it, which is why it sits under
[Changes beyond the study](docs/USABILITY-STUDY.md#changes-beyond-the-study) rather than in
the table above, and the migration is recorded there too: of the demo account's runs, 102
carried a label matching more than one experiment, and no rule could pick the right parent
for them, so the demo runs were regenerated instead of assigned on a coin flip.

## Running it locally

You need Node 20 or newer and a MongoDB database. A free Atlas M0 cluster works, and so
does Mongo in Docker.

```bash
git clone https://github.com/MayankTamakuwala/Ablation.git
cd Ablation
npm install
cp .env.example .env
```

Open `.env` and set `MONGODB_URI`. For Atlas, go to Network Access and allow `0.0.0.0/0`,
otherwise your own address is blocked. For a local database:

```bash
docker run -d --name ablation-mongo -p 27017:27017 mongo:8
# then set MONGODB_URI=mongodb://127.0.0.1:27017 in .env
```

Populate the database. There are two seed scripts, one per collection. Run both, and run
them in this order: the runs script attaches its records to the demo account, so it exits
with `Demo account not found. Run npm run seed first.` if the first script has not been run
yet.

```bash
npm run seed                                  # models, experiments, demo account
node --env-file=.env scripts/seed-runs.js     # runs
```

The first pulls the 1,000 most downloaded models from the Hugging Face Hub, generates 1,040
synthetic experiments, and creates the demo account to own them. The second generates 1,100
synthetic runs for the same account. Neither needs an API key. Together they take about
thirty seconds, and the first prints the demo credentials when it finishes:

```
demo / ablation2026
```

Both are deterministic. They use a seeded pseudorandom number generator, so the same seed
produces the same database every time.

Then start the two development processes, in two terminals:

```bash
npm run dev         # Express API on http://localhost:3000
npm run dev:client  # React client on http://localhost:5173
```

Open http://localhost:5173 and sign in.

Two processes is a development-only arrangement. Vite serves the client and proxies `/api`
through to Express so the browser sees a single origin, which is what keeps the session
cookie working. In production there is one origin for real and no proxy, which is why
`vite.config.js` sets `changeOrigin: false`.

### Scripts

| Command                                     | What it does                             |
| ------------------------------------------- | ---------------------------------------- |
| `npm run dev`                               | Express API on port 3000, reads `.env`   |
| `npm run dev:client`                        | Vite dev server on port 5173             |
| `npm start`                                 | Express API without reading `.env`       |
| `npm run seed`                              | Models, experiments and the demo account |
| `node --env-file=.env scripts/seed-runs.js` | Runs for the demo account                |
| `npm run backfill:runs`                     | Attach pre-Project 4 runs to experiments |
| `npm run build`                             | Build the client to `client/dist`        |
| `npm run preview`                           | Serve the production build locally       |
| `npm run lint`                              | ESLint across server, scripts and client |
| `npm run lint:fix`                          | ESLint with autofixes applied            |
| `npm run format`                            | Format everything with Prettier          |
| `npm run format:check`                      | Check formatting without writing         |

Seed volumes are configurable through the environment: `SEED_MODELS` (default 1000),
`SEED_EXPERIMENTS` (default 1040) and `SEED_RUNS` (default 1100).

`backfill:runs` is only needed against a database that predates Project 4, where runs carry
a typed `experimentLabel` and no `experimentId`. It matches each run's label against the
titles of that account's experiments and reports before it writes anything. Pass `--apply`
to commit the change. It never guesses: a label matching no experiment and a label matching
more than one are both reported and left alone, so running it twice is safe and running it
on an already migrated database does nothing.

## Deployment

The whole app is one Vercel project. There is no separate backend host.

```
repository root
  ├── buildCommand: npm run build
  │     └── vite build
  │           └── client/dist  ──►  served as static files
  │
  └── api/index.js  ──►  wrapped into a serverless function at /api
```

`vercel.json` supplies all three pieces of configuration:

```json
{
  "installCommand": "npm ci --include=dev",
  "buildCommand": "npm run build",
  "outputDirectory": "client/dist",
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

The first rewrite sends every `/api/*` path to the one function, and Express routes it
internally from there. Both come from the same domain, which is why there is no cross origin
request anywhere and the app needs no CORS middleware at all.

`installCommand` is `npm ci --include=dev` rather than the default `npm install`, and both
halves of it matter.
`npm install` is allowed to resolve a dependency range to something newer than the lockfile
and it reuses a cached `node_modules`; `npm ci` deletes `node_modules` and installs exactly
what `package-lock.json` pins. A deploy that resolved React differently from the lockfile
produced a bundle where the React namespace was still null when `BrowserRouter` first called
`useRef`, so the client threw before it mounted and the page stayed blank while every asset
returned 200. The same commit built from the lockfile mounts correctly, which is how the
install was identified as the cause rather than the code.

`--include=dev` is not decoration. The build runs with `NODE_ENV=production`, and under that
setting `npm ci` omits `devDependencies`. Vite is a `devDependency`, so a plain `npm ci` here
installs no Vite, `npm run build` exits with `vite: command not found`, and the deploy fails
without replacing the previous one. The symptom is the worst kind: the site keeps serving
whatever was last deployed, so a failed build looks exactly like a build that never ran.

Vite is also configured to dedupe React. `root` is `client/`, so module resolution starts
there and anything sitting in `client/node_modules` takes precedence over the real install at
the repository root. Vercel restores a build cache between deployments, and `npm ci` only
clears the root `node_modules`, so a stale copy of React left over from before the two
`package.json` files were merged survived in `client/node_modules` and was bundled alongside
the real one. With two copies, react-dom sets the hook dispatcher on one and `BrowserRouter`
reads it from the other, finds `null`, and throws before the app mounts. `resolve.dedupe` in
`vite.config.js` pins those packages to the root install whatever else is lying around, which
was confirmed by reproducing the duplicate in a Linux container and watching the bundle go
back to its correct size.

The second rewrite is the single page app fallback, and the order matters. Every path that is not
under `/api` returns `index.html` so the router can read it, which is what makes a direct hit
on `/runs` work instead of returning the platform's 404. The negative lookahead is what keeps
it from swallowing the API.

`api/index.js` exports the Express app without ever calling `listen()`. `server/local.js`
is the file that calls `listen()`, and it only runs in development. Nothing starts a
long-lived server in production.

### Project settings that matter

| Setting          | Value                             | Why                                                                                                                            |
| ---------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Root Directory   | the repository root, not `client` | Pointing it at `client` hides `api/` and `server/` from the build, so the site deploys with no backend and every API call 404s |
| Framework Preset | Other                             | Choosing Vite makes Vercel override `outputDirectory` back to `dist`, and the build then fails to find its own output          |
| Build Command    | leave the override off            | `vercel.json` already supplies it                                                                                              |
| Output Directory | leave the override off            | same                                                                                                                           |

### Environment variables

Set all three in the Vercel project, scoped to Production, Preview and Development:

| Name             | Notes                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`    | The Atlas connection string. Atlas Network Access must allow `0.0.0.0/0`, because serverless functions have no fixed IP |
| `MONGODB_DB`     | `ablation`                                                                                                              |
| `SESSION_SECRET` | A long random string. Without it the app falls back to a development default that is visible in the source              |

## Troubleshooting

### The seed or the server cannot reach Mongo

Atlas hands you two connection strings, and on some networks only one of them works.

The default looks like `mongodb+srv://...`. The `+srv` part means the driver has to make a
DNS SRV lookup to discover the cluster hosts, and plenty of networks, campus Wi-Fi and VPNs
especially, only forward ordinary A records. When that lookup is refused you get:

```
Error: querySrv ECONNREFUSED _mongodb._tcp.your-cluster.mongodb.net
```

That is your DNS resolver, not the cluster and not your credentials. Two ways out.

**Use the legacy connection string.** In Atlas, go to Connect, then Drivers, then pick an
older Node.js version from the driver version dropdown. You get a string that names the
shard hosts directly, so no SRV lookup happens at all:

```
mongodb://USER:PASSWORD@cluster-shard-00-00.xxxxx.mongodb.net:27017,cluster-shard-00-01.xxxxx.mongodb.net:27017,cluster-shard-00-02.xxxxx.mongodb.net:27017/?ssl=true&replicaSet=atlas-xxxxxx-shard-0&authSource=admin
```

Drop that into `MONGODB_URI` and it works on networks where the `+srv` form does not. The
tradeoff is that the hostnames are pinned, so if Atlas ever moves the cluster you have to
fetch a fresh string.

**Or fix DNS on your machine**, by pointing your system resolver at `1.1.1.1` or `8.8.8.8`.
That fixes every `+srv` connection, not just this project.

We deliberately did not put a DNS workaround in the code. Calling `dns.setServers()` inside
the app would override the resolver in every environment, including production, to work
around one machine's network.

### A missing file returns 200 instead of 404

The deployment serves `index.html` for any path that is not a real file and is not under
`/api`, which is the usual single page app fallback. If you are checking whether an asset
deployed, look at the content type rather than the status code. A request for `/og.png`
that comes back as `text/html` means the file is not there, even though it returned 200.

### Sign in works locally but not in production

That is almost always `trust proxy`. The session cookie is set `secure` in production, so
the browser only stores it over https, and Express only considers a request secure if it
trusts the `x-forwarded-proto` header the platform sets. `server/app.js` calls
`app.set("trust proxy", 1)` for exactly this reason. Removing that line produces a
deployment where sign in silently does nothing.

## Project layout

```
api/index.js                Vercel entry, exports the Express app without listening
vercel.json                 Build command, output directory and the /api rewrite
.vercelignore               Keeps docs and wireframes out of the deployment upload
server/
  app.js                    Express setup, sessions, error handling
  local.js                  Development only, the one file that calls listen()
  validate.js               Shared validation, field limits, status whitelist
  validate-runs.js          Run validation and the sortable field whitelist
  auth/password.js          scrypt hashing with a per user salt
  auth/passport.js          Local strategy and the requireAuth guard
  db/client.js              MongoClient cached across serverless invocations
  db/users.js               User lookup and creation
  db/experiments.js         Queries for the experiments collection
  db/runs.js                Queries for the runs collection
  db/models.js              Read only queries for the model catalog
  routes/auth.js            Register, sign in, sign out, session check
  routes/experiments.js     CRUD for experiments
  routes/runs.js            CRUD for runs
  routes/models.js          Catalog search and task list
scripts/
  seed.js                   Hugging Face models, experiments, demo account
  seed-runs.js              Synthetic runs
  backfill-run-experiments.js  Attaches legacy runs to experiments by title
client/
  index.html                Single page shell, link preview tags
  public/og.png             1200x630 link preview image, served at /og.png
  public/favicon.svg        Site icon
  src/main.jsx              React entry
  src/App.jsx               Session check, then sign in or the app
  src/lib/api.js            Every fetch call in the client lives here
  src/lib/chart.js          Axis scales and number formatting for the chart
  src/hooks/useRuns.js      Run loading, filtering and sorting state
  src/hooks/useRunMetrics.js   The per learning rate summary behind the chart
  src/hooks/useElementWidth.js Element width, so the chart draws at real pixels
  src/components/           One component per file, each with its own CSS module
  src/styles/               Design tokens, resets, shared control styles
docs/                       Design document, usability study and screenshots
wireframe/                  The wireframes the design document is built on
```

## API

Everything under `/api` returns JSON. Every route except register and sign in requires an
authenticated session, carried in an `httpOnly` cookie.

| Method | Route                       | Purpose                                                                         |
| ------ | --------------------------- | ------------------------------------------------------------------------------- |
| GET    | `/api/health`               | Liveness check                                                                  |
| GET    | `/api/auth/me`              | The signed in user, or `null`                                                   |
| POST   | `/api/auth/register`        | Create an account and sign in                                                   |
| POST   | `/api/auth/login`           | Sign in                                                                         |
| POST   | `/api/auth/logout`          | Destroy the session                                                             |
| GET    | `/api/experiments`          | Your experiments, with `status`, `dataset`, `search`, `limit`, `skip`           |
| GET    | `/api/experiments/datasets` | The distinct datasets this account has used                                     |
| POST   | `/api/experiments`          | Create one                                                                      |
| GET    | `/api/experiments/:id`      | One experiment                                                                  |
| PUT    | `/api/experiments/:id`      | Update one, relabelling its runs if the title changed                           |
| DELETE | `/api/experiments/:id`      | Delete one and every run attached to it                                         |
| GET    | `/api/runs`                 | Your runs, with `sort`, `order`, `reproduced`, `experimentId`, `search`, paging |
| POST   | `/api/runs`                 | Log a run                                                                       |
| GET    | `/api/runs/metrics`         | Accuracy and loss per learning rate, for the chart                              |
| GET    | `/api/runs/:id`             | One run                                                                         |
| PUT    | `/api/runs/:id`             | Update one                                                                      |
| DELETE | `/api/runs/:id`             | Delete one                                                                      |
| GET    | `/api/models`               | Catalog search, with `search`, `task`, `limit`                                  |
| GET    | `/api/models/tasks`         | Distinct task names and the catalog size                                        |

Both list endpoints return `{ items, total, counts, limit, skip }`. `counts` holds the
totals the filter chips display: per status for experiments, reproduced and not reproduced
for runs. `/api/runs` also echoes the `sort` and `order` it applied, so the table can never
show a sort indicator that does not match what the server did.

Runs can be sorted on `createdAt`, `accuracy`, `loss`, `learningRate`, `batchSize`,
`epochs`, `seed` and `durationMinutes`. Any other value is rejected rather than passed
through, so the query string can never name an arbitrary document path.

`GET /api/runs/metrics` returns `{ points, rates, total }`, where each point is one
learning rate with its run count, how many of those reproduced, and the mean and
population standard deviation of accuracy and loss. It takes the same `reproduced`,
`search` and `experimentId` filters as the list, so the chart and the table always show
the same slice. The grouping happens in the database rather than in the browser, and at
most 24 learning rates come back: `rates` says how many there were in total, so the view
can say it is showing a subset instead of quietly dropping points. The route is declared
before `/api/runs/:id`, or the id route answers for it.

`POST /api/runs` and `PUT /api/runs/:id` take an `experimentId`, not an experiment name.
The id has to be a 24 character hex string and it has to load as an experiment owned by the
account making the request, or the write is rejected. Validation checks the shape, the route
proves it exists, and the route is also what copies the current title onto the run.

## A few notes on how it is built

**Every component declares its props.** Sixteen of the nineteen `.jsx` files assign
`propTypes`. The three that do not, `ExperimentList`, `RunsPage` and `main.jsx`, define no
component that takes any: the first two are route elements and the third is the entry
point. Each carries a comment at the export saying so, so a reader never has to work out
whether a declaration was forgotten or was never needed. `App` is in the sixteen because
of the local `Section` helper it defines; `App` itself takes no props either, and says so
the same way.

**Sessions live in Mongo, not in memory.** The app is deployed as a serverless function,
and two requests are not guaranteed to reach the same instance, so an in-memory session
store would sign people out at random. `connect-mongo` puts them in a `sessions`
collection instead. The Mongo client itself is cached on `globalThis` for the same reason,
so a thawed function reuses its connection pool rather than opening a new one per request.

**Passwords use `crypto.scrypt`** from the Node standard library rather than bcrypt. It
needs no native build step, which matters on a platform that installs dependencies fresh on
every deploy, and comparison goes through `timingSafeEqual`.

**Sign in gives the same error** for an unknown username and a wrong password. Different
messages would turn the form into a way to find out which accounts exist.

**Pagination sorts by a timestamp and then `_id`.** Without the tiebreak, records sharing a
timestamp can shift between pages as you move through them, and the same row shows up twice.
The seed produces many identical timestamps, so this is not theoretical.

**The two halves validate the base model differently.** `POST /api/runs` rejects a model
identifier that is not in the catalog. `POST /api/experiments` does not: it checks the
length and accepts the string, and the model picker in the form is what steers you to a
real identifier. The stricter rule is the better one, and matching them up is a small
change rather than a redesign.

**Routing is React Router, and signing in does not lose your place.** `/experiments` and
`/runs` are real routes, so the browser's back and forward move between sections instead of
leaving the app, and either section can be bookmarked or opened in a new tab. While signed
out the sign in screen renders for whatever the path happens to be, and the path is left
untouched, so signing in drops you on the page you originally asked for. There is no
"redirect back to where you came from" bookkeeping anywhere, because the URL never stopped
being the thing that was asked for.

## Usability study

Three participants ran the application in moderated sessions on December 2, 2026, each
working through five scored tasks and a post-test questionnaire. The sessions produced
sixteen issues, prioritised with MoSCoW.

The full report is in **[docs/USABILITY-STUDY.md](docs/USABILITY-STUDY.md)**: the protocol,
the verbatim task scripts, per-participant notes, the scored results and all sixteen issues
with the change each one calls for.

That copy is anonymized. Participants appear only as P1, P2 and P3, and the session
recordings are not in this repository: they show faces and names, so they were submitted
privately for grading instead.

### What the study changed

| #   | Issue                                           | Priority | Shipped                          |
| --- | ----------------------------------------------- | -------- | -------------------------------- |
| 1   | Creating an experiment is not discoverable      | Must     | Yes, [#6](../../issues/6)        |
| 2   | Sortable columns have no resting affordance     | Must     | Yes, [#7](../../issues/7)        |
| 3   | The model picker does not confirm a selection   | Must     | Yes, [#8](../../issues/8)        |
| 4   | No URL routing, Back leaves the application     | Should   | Yes, [#17](../../issues/17)      |
| 5   | Changing status requires the full edit form     | Should   | Yes, [#18](../../issues/18)      |
| 6   | Pagination sits below the fold                  | Should   | Yes, [#19](../../issues/19)      |
| 7   | No grouping except by status                    | Should   | Yes, [#21](../../issues/21)      |
| 8   | Alignment and spacing on the runs filter toggle | Should   | Yes, [#11](../../issues/11)      |
| 9   | Reproduced and not reproduced look alike        | Should   | Yes, [#20](../../issues/20)      |
| 10  | Getting in takes more work than it should       | Could    | Yes, [#28](../../issues/28)      |
| 11  | Search does not tolerate imperfect recall       | Could    | Part, [#29](../../issues/29)     |
| 12  | Users prefer abandoning to deleting             | Could    | Yes, with [#18](../../issues/18) |
| 13  | No guidance on a good title or question         | Could    | Yes, [#30](../../issues/30)      |
| 14  | Concluded experiments offer meaningless edits   | Could    | Yes, [#31](../../issues/31)      |
| 15  | No loading state on filter changes              | Could    | Yes, [#32](../../issues/32)      |
| 16  | No visualisation of run metrics                 | Would    | Yes, [#33](../../issues/33)      |

All sixteen were addressed: every **Must**, every **Should**, every **Could**, and the
**Would**. [#33](../../issues/33), a chart of run metrics, was the largest item on the
list and the one the study itself marked as a future iteration; it was built here
instead, as the [chart view](#the-chart-and-why-it-is-two-panels) on the runs section.

Two of those answers are narrower than the issue, and it is worth saying which:

**Issue 11 is marked Part, not Yes.** The issue asked for either tolerant matching or
visible guidance, and this is the guidance. Matching is still a plain case-insensitive
substring: a misspelling still returns nothing. What changed is that an empty result now
names what it searched and how, so it reads as "no record contains that string" rather
than as silence. Real typo tolerance means a text index or a trigram comparison on the
server, which is a different piece of work from the one the empty state needed.

**Issue 14 was a decision before it was a change: warn, do not lock.** A participant asked
how an experiment that had already run could still have its model changed. That is a fair
question about meaning rather than about permission. Disabling the field would answer it by
making a concluded record impossible to correct, and a record can be concluded and still
have the wrong model typed into it. So the form says what the edit means, in a note above
the field, and still allows it. The suggestion to log a different model as its own
experiment is in the note, because that is usually what the question is really about.

Three further pieces of work are not single numbered study issues: the keyboard and screen
reader audit ([#9](../../issues/9), [#10](../../issues/10)), the shared control palette
([#12](../../issues/12)), and attaching runs to experiments by id, which no participant
raised and which is described under Experiments below.

## Design

### Hierarchy, and what the eye reaches first

Both list screens read in the same order, top left first: the one action you came to
perform, then the way to find a record that already exists, then the way to narrow the
list, then the records.

| Order | Experiments                       | Runs                       |
| ----- | --------------------------------- | -------------------------- |
| 1     | `+ New experiment`, filled accent | `+ Log run`, filled accent |
| 2     | Search                            | Search                     |
| 3     | Status chips                      | Reproduced chips           |
| 4     | The list                          | The table                  |

That is also the DOM order, so the tab sequence and the visual sequence are the same
sequence rather than two orders that happen to agree.

It did not start that way. Through Project 3 both toolbars ran filter, then search, then
the primary action, which put the one filled button on the screen at the far right, last in
reading order and last in the tab order. The two screens also disagreed with each other, so
the button moved when you switched sections. The create button and the search box stay
adjacent through the change, because the study found all three participants typing into
search when they meant to create.

One salient element per screen is the rule the palette already enforces: the filled accent
button is the only filled accent thing on the page, so there is nothing for it to compete
with.

### Density

Both sections list records a person is scanning, not reading, and through Project 3 both
were far too loose for that.

|                                       | Project 3 | Now      |
| ------------------------------------- | --------- | -------- |
| Experiment row height                 | 162px     | **62px** |
| Experiments visible in a 900px window | 4         | **8**    |
| Run row height                        | 109px     | **61px** |
| Runs visible in a 900px window        | 7         | **9**    |

An experiment was a bordered card with its own margin, so a list of 1,040 records showed
four of them and every pair of records carried two borders and a gap between them. That is
a lot of furniture for a log. The list is now one panel of ruled rows, the same container
the runs table already used, which also means the two sections finally read as the same
product. The hairline between two rows does in one pixel what the gap and four card edges
were doing in roughly twenty, and that is most of where the height went.

The study's complaint about pagination was really a complaint about density: both
participants who raised it were scrolling because four records at a time is not enough to
work with. Repeating the pagination bar answered the symptom; this answers the cause.

Two details worth recording, because both are easy to get wrong:

- Titles and model identifiers are clamped with `line-clamp`, not `white-space: nowrap`.
  `nowrap` would cap the height by making the column's own minimum width the entire
  string, which is the runs table's width problem reintroduced from the other direction.
  Clamping leaves the text wrapping and only limits how much is drawn, so the full value
  stays in the DOM for a screen reader.
- The row cannot go below about 60px, and that is deliberate. Every control that shares a
  row is at least `--control-height`, 44px, which is the touch target minimum. The limit
  on density here is an accessibility decision, not a layout one.

### Spacing, and making the table fit

Every margin, gap and padding value comes from a four pixel scale declared in
`tokens.css`, and nothing uses a value off it. Every control that can share a row is at
least `--control-height`, 44px, which is what lets a button, an input and a filter chip
line up on one edge instead of each sitting at its own height.

The runs table did not fit. Eleven columns of figures needed 1,412px inside a container
capped at 1,006px, so it overflowed by 406px at **every** window width: widening the
browser did nothing, because the cap was a max-width and not the window. Loss, the
duration and both row actions sat off the right edge behind a horizontal scrollbar that
nothing advertised. Four changes fixed it:

- The runs route gets a wider container than the rest of the app, 1,360px. A reading
  measure is for prose, and a table is not prose.
- Cell padding is one step tighter horizontally than vertically, because eleven columns
  multiply every horizontal value by eleven.
- `Duration (min)`, the widest header, became `Minutes`.
- Run titles break anywhere, like the model identifiers below them already did. A single
  experiment named after a Hugging Face model was setting the width of the whole table.

It now fits with nothing cut off at 1440px and at 1280px. Below that it still scrolls,
because eleven columns genuinely do not fit a narrow window, so the scroll container
carries a gradient at whichever edge has more content behind it. That cue is the part that
was missing before, not the scrolling.

That wider container left a defect behind it. The page width had been a constant written
in two stylesheets, and only the content stylesheet was changed, so on the runs section
the header stayed 1,040px wide while the content under it ran to 1,360px: the brand sat
160px inside the `h1` below it. The width is now one custom property, `--shell`, declared
on the page wrapper and read by both, so the header and the content cannot drift apart
again. Measured at 1440, 1280, 1024, 820 and 480px, on both sections: the brand and the
`h1` share a left edge and the header and the main element share a right edge at every
one.

### The chart, and why it is two panels

Accuracy runs 0 to 1 and loss does not, so the two cannot share a y axis. The tempting
answer is one plot with a second y axis on the right, and it is the wrong one: the point
at which two unrelated scales are lined up is arbitrary, so the chart invents a
relationship the data does not contain. They are drawn as two panels over one shared x
axis instead, which compares them honestly and costs only vertical space.

The x axis is logarithmic, because the learning rates in the seeded data span 1e-5 to
1e-3 and a linear axis would pile six of the seven into the left eighth of the plot.

Each panel carries one line, so there is no legend: a legend exists to tell series apart,
and a single series has nothing to be told apart from. The panel title says what is
plotted. Around each line is a band of one standard deviation either side of the mean,
drawn as a 12% wash rather than a solid fill, so it reads as context for the line rather
than as a second mark competing with it. Minimum and maximum were the first attempt and
were useless: across several hundred noisy runs the extremes are nearly the full range of
the metric, which draws a band that says nothing.

Only one value is labelled per panel, the best one. A number beside all seven points is
seven numbers nobody reads; the rest are in the readout under the chart and in the table
under that.

### Why this palette

The application is a lab notebook. Someone opens it to read numbers they are going to make
a decision on, so the palette is built to keep colour out of the way of the data.

- The page is warm off white (`#fbfaf8`) rather than pure white, and the panels that hold
  records sit on `#ffffff`. The one step of brightness is what separates the records from
  the page without a drop shadow or a heavy border competing with the figures inside them.
- Exactly one accent (`#2b50d8`) carries every confirming action, the current sort direction
  and the focus ring. Because it appears nowhere else, a blue element on screen always means
  "this is the thing you act on or the thing you are on".
- Exactly one danger colour (`#b3261e`) carries every destructive action. It is outlined in a
  list row and filled only inside the confirmation dialog, so the irreversible version of the
  button looks different from the one that merely asks.
- The four experiment statuses have their own colours, but the status is always written out
  as text as well. Hue is a second channel, never the only one, so the list still reads under
  colour blindness and in forced-colours mode.

### Typography

Three families, each with one job, none of them a browser default.

| Family            | Token            | Where it is used                                     |
| ----------------- | ---------------- | ---------------------------------------------------- |
| Space Grotesk 600 | `--font-heading` | The wordmark, every `h1` and `h2`, the sign in title |
| Inter 400/500     | `--font-body`    | Body text and every control                          |
| IBM Plex Mono 400 | `--font-mono`    | Figures and model identifiers                        |

**Why this pairing.** Inter was drawn for user interfaces at small sizes, with open
apertures and a tall x-height, which is what keeps a dense table legible. Space Grotesk is a
geometric grotesque with much more character in its letterforms: the single storey `a`, the
flat-sided `G`. Setting headings in it means a heading reads as a heading from its shape
rather than only from being larger, so the type scale can stay narrow. Those two carry
contrast without clashing, because neither is a serif and both are built on the same
rectangular skeleton.

**Why a third face for numbers.** Every figure in the runs table (learning rate, batch size,
epochs, seed, accuracy, loss, duration) is monospaced and right aligned, so a column of
accuracies lines up on the decimal point and reads as magnitudes rather than as eight
unrelated strings. Model identifiers like `distilbert-base-uncased` get the same face for a
different reason: in a monospace, a misread character in an identifier you are about to copy
is much harder to make.

**The scale is five sizes**, declared as tokens in `client/src/styles/tokens.css` and used
nowhere else: `2rem` for the page title, `1.25rem` for section headings, `1rem` for body,
`0.9375rem` for secondary text and table figures, `0.8125rem` for captions. Weights are just
as restricted: four across the three families, and writing this section is what found the
fifth. Space Grotesk 500 was being downloaded and never set on anything, so the font request
now asks for 600 alone.

**Nothing depends on the fonts arriving.** Each stack ends in a system fallback
(`system-ui`, `ui-monospace`) and the Google Fonts link is `display=swap`, so text paints
immediately in the fallback instead of sitting invisible while a font loads.

## Accessibility

Every colour in `client/src/styles/tokens.css` was measured before any component was
written, and the ratio is recorded next to it in the file.

- Body text is `#14181f` on `#fbfaf8`, which is 17.06:1. Muted text is 5.75:1. Both clear
  the WCAG AA threshold of 4.5:1 for normal text.
- Control boundaries use a separate token. The decorative hairline `#e3e0d8` is 1.26:1,
  which would have failed the 3:1 non-text contrast rule if it had been used on inputs, so
  `--line-control` at 3.53:1 exists for every control border.
- The four status colours were chosen to clear 4.5:1 on white individually, so the status
  is never carried by hue alone and is also spelled out in text.
- Focus rings are `2px solid` the accent colour with a `2px` offset. The offset is what
  keeps the ring visible against a filled accent button.
- The delete confirmation is a native `<dialog>` with `showModal()`, so focus trapping, the
  backdrop, background inertness and Escape are browser behaviour rather than
  reimplementations.
- Every control is a real `<button>`, `<input>`, `<select>` or `<form>`. There are no
  clickable `div` elements anywhere in the client.
- Animation is guarded by `prefers-reduced-motion`.
- **The chart is not the only way to read the chart.** The SVG is `aria-hidden`: a drawing
  announced element by element is noise, and everything in it is already somewhere a
  screen reader can reach. The caption above the plot names the measure and states the
  headline in words, the readout under it gives the point the scrubber is on, and the
  table under that carries every point as numbers.
- **The scrubber is a native `<input type="range">`.** Arrow keys, Home, End, Page Up and
  Page Down, pointer drag and touch all come with it, and so does the announcement. Its
  `aria-valuetext` reads `Learning rate 1e-4, 94 runs, mean accuracy 0.775, mean loss
0.534` rather than `4 of 7`. The visible readout deliberately is not a live region as
  well: a slider already announces itself, and doing both reads every step twice.
- **Forced colours are handled explicitly.** A `fill` set from a custom property is not
  swapped out by the forced palette, so the line, the markers, the band and every piece of
  text inside the SVG name a system colour in a `forced-colors` block. Without it the
  panel titles stayed near black on a black canvas.

### Audit results

Audited on 8 December 2026 with axe-core 4.14.1 and Lighthouse 13.7.0, driven over the
Chrome DevTools Protocol, axe re-run on 9 December against the reordered toolbars and the
widened runs table, and again on 10 December against the chart view. Every pass was run
against the production build rather than the dev server, since the two have produced
different bundles here before.

| State                            | axe violations |
| -------------------------------- | -------------- |
| Signed out, sign in screen       | 0              |
| Signed in, experiments list      | 0              |
| Signed in, runs table            | 0              |
| Delete confirmation dialog open  | 0              |
| Log run form open                | 0              |
| Chart view                       | 0              |
| Chart view after scrubbing       | 0              |
| Chart view filtered to one slice | 0              |
| Chart view with nothing to plot  | 0              |

Lighthouse accessibility: **100 / 100**, with no failing audits. Lighthouse leaves ten checks
that it cannot automate; those are covered by the keyboard pass below rather than left
unexamined.

Two violations were found and fixed during this audit. The sign in screen rendered a plain
`div`, so the page had no `main` landmark and every element on it sat outside any landmark
(`landmark-one-main`, `region`). An experiment row used an `h3` directly under the page `h1`,
which skipped a level (`heading-order`).

The keyboard pass was run with dispatched key events rather than scripted focus calls, so it
exercises the same path a person using a keyboard would.

| Check                                 | Result                                                                                                                                             |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab order matches visual order        | Matches on the sign in screen, the experiments list and the runs page                                                                              |
| Visible focus ring on every stop      | Present on every stop, `2px` solid `#2b50d8`                                                                                                       |
| Sign in without a mouse               | Completes                                                                                                                                          |
| Runs table sorting from the keyboard  | Enter cycles unsorted, descending, ascending                                                                                                       |
| Model picker from the keyboard        | Type, Tab into the results, Enter selects, Change clears, each step announced in the live region                                                   |
| Delete dialog focus containment       | Tabbing never reaches a control outside the dialog                                                                                                 |
| Delete dialog Escape                  | Closes                                                                                                                                             |
| Scrubbing the chart from the keyboard | Tab reaches the slider, arrows step point by point, End jumps to the last, the crosshair, the axis label, the readout and the table row all follow |

Focus inside the open dialog cycles Cancel, the document, Delete run, and back. The stop on
the document is Chrome's own wrap behaviour at the edge of a modal `<dialog>`; the page
behind stays inert and none of its controls are reachable, which is the property that
matters.

No warnings are being carried deliberately, so there is nothing in this section left to
justify.

## Who built what

The professor asked that each student write the full stack for their own stories rather
than splitting the work into a frontend half and a backend half. We did it that way.

|                      | Collection    | Server                                                                                            | Client                                                                                                                                                                            |
| -------------------- | ------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mayank Tamakuwala    | `experiments` | `db/experiments.js`, `routes/experiments.js`, `validate.js`, auth and sessions, `scripts/seed.js` | `ExperimentList`, `ExperimentRow`, `ExperimentForm`, `ModelPicker`, `ExperimentPicker`, `StatusFilter`, `Pagination`, `ConfirmDialog`, `SortIndicator`, `SignInForm`, `AppHeader` |
| Varshith Sai Pothula | `runs`        | `db/runs.js`, `routes/runs.js`, `validate-runs.js`, `scripts/seed-runs.js`                        | `RunsPage`, `RunTable`, `RunRow`, `RunForm`, `ReproducedFilter`, `ConfirmDeleteDialog`, `useRuns`                                                                                 |

The model catalog is shared reference data that both halves read and neither writes.

That split held cleanly through Project 3. Project 4's design, accessibility and usability
work does not respect it, because the problems the study found do not: the sort affordance
and the experiment picker are listed above under the person who wrote them, but they live
in the runs half. `git log --follow <file>` is the authority on any individual file.

## Known limitations

- **Re-running `npm run seed` can leave the catalog above 1,000 models.** Models are
  upserted by id, so an entry that has since dropped out of the Hugging Face top 1,000 stays
  behind rather than being removed. A fresh database always lands on exactly 1,000.
- **There is one shared demo account.** That is deliberate for a project a grader will open
  without registering, but it means anyone signed in as `demo` can edit the same records.
- **No password reset and no email.** Accounts are username and password only.
- **The runs table scrolls sideways below about 1280px.** Eleven columns of figures do not
  fit a narrow window. The scroll container shows a gradient at whichever edge has content
  behind it, but a column is still a scroll away rather than on screen.
- **The chart plots at most 24 learning rates.** Learning rate is a free number, so an
  account that never reuses a value would produce one point per run. Past 24 distinct
  rates the chart keeps the busiest 24, says so above the plot, and leaves the rest to the
  table. In practice a sweep uses a handful of standard values and the cap is never
  reached.
- **The chart shows mean and spread, not individual runs.** It answers which learning rate
  tends to work, not which single run was best. The table view is still where an
  individual run lives.
- **The two seed scripts are separate, and the order is now load bearing.** `npm run seed`
  does not populate runs, and the runs script has to be run on its own. It can no longer
  invent an experiment name to attach a run to, so against an account with no experiments it
  exits with `No experiments found for this account. Run npm run seed first.` rather than
  writing records that point nowhere.

## Design document

The design document, with personas, user stories, wireframes and the accessibility
decisions behind the palette, is at
[docs/DESIGN-DOCUMENT.pdf](docs/DESIGN-DOCUMENT.pdf).

## License

MIT. See [LICENSE](LICENSE).

## Data

The model catalog comes from the [Hugging Face Hub](https://huggingface.co) public API,
which is free and needs no key. Experiment and run records are synthetic, generated by a
seeded pseudorandom number generator so the same seed produces the same database.

## Peer Review

Really nice work! Every query is scoped to the signed-in user, validation is thorough, sort fields are whitelisted and search text is escaped, so the API feels solid. I left a few notes in the code: one worth a look is how editing a run saves its experimentId, and the other two are small optional ideas. Overall a well-built, thoughtful project, and a pleasure to review!

- Aaryan Kathole
