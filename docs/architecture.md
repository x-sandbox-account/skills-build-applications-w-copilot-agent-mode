# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React routes and shared API client helpers for each capability. Keep fetch/data-state handling in presentation components and render loading, empty, success, and accessible error states.
- Logic tier decision: Put Express routes under `/api/*`, validate request input in routes or services, and keep database operations in explicit service functions. Return deliberate 4xx responses for invalid references and unknown users instead of allowing cast or server errors.
- Data tier decision: Define Mongoose schemas for users, teams, activities, and workouts, with required fields and ObjectId references. Use the shared database configuration and stable, idempotent seed upserts.
- Activity tracking approach: Validate `userId` and `teamId` as ObjectIds that exist before creating an activity. Set `points` and `occurredAt` in the service, and return the created/listed activity in the API contract shape.
- Team management approach: Require a team name and mascot, default `members` to an empty array, and validate member ObjectIds before creating or exposing team records.
- Leaderboard approach: Aggregate activity points by team, sort descending, and add a 1-based rank to each teamName/totalPoints entry.
- Workout suggestions approach: Match the user's email, choose recommendations by the user's fitness goal or recent activity type, and include a reason that explains the match. Return a deliberate 4xx for an unknown email.

## Bounded data-tier plan

Keep this pass limited to `octofit-tracker/backend/src/models` and `octofit-tracker/backend/src/scripts/seed.ts`. Do not change API routes or services, React files, or the API and frontend contracts.

1. Add Mongoose required validation for user `name`, `email`, and `fitnessGoal`; team `name` and `mascot`; activity `user`, `team`, `type`, `minutes`, `points`, and `occurredAt`; and workout `focus`, `minutes`, and `difficulty`. Keep the existing field names, types, and ObjectId references. Trim required text values so whitespace-only strings are not meaningful.
2. Preserve teams' `members` array and its empty-array default. Do not add enums or numeric limits in this pass; they would narrow accepted values beyond the demonstrated contract.
3. Keep the stable, non-destructive seed upserts. Their current fixtures provide the required values, and the data-tier seed test already verifies idempotency, unrelated-record retention, and reconciliation of a demo user's previous team membership. Change seed data only if a model constraint exposes a missing required fixture field.
4. Run `npm run test:data --prefix octofit-tracker/backend`. Done means all five data-tier tests pass, including missing-field validation and the existing seed guarantees. API and frontend tests are outside this bounded pass.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` - Verify schemas and idempotent seed behavior. Before implementation: 4 of 5 tests failed because user, team, activity, and workout validation was missing; idempotent seeding passed.
- API command: `npm run test:api --prefix octofit-tracker/backend` - Verify activity/team routes, leaderboard aggregation, and workout suggestions. Before implementation: all 4 tests failed; activity/team validation returned `501`, leaderboard returned no entries, and suggestions were not user-specific.
- Frontend command: `npm test --prefix octofit-tracker/frontend` - Verify routed data rendering and loading, empty, success, and error states. Before implementation: all 15 tests failed because API-backed presentation behavior was not implemented.
- Backend build command: `npm run build --prefix octofit-tracker/backend` - Verify backend TypeScript types and compilation. Before implementation: passed.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` - Verify frontend TypeScript types and Vite production build. Before implementation: passed.
