# Graveyard Shift

A **spooky trivia survival game** for any course in the shared question bank. Everyone plays for themselves on their
phone; the projector is the cemetery. Each round is one multiple-choice question (faster right answers score more).

- **The Crypt:** the living who miss go down for a challenge: **Pick a Grave** (choose a tombstone; one is cursed) or
  **Speed Dig** (three quick questions in 30 seconds; get two right).
- **Ghosts:** lose the challenge and you're a ghost. Ghosts keep answering every question; three right answers bring
  a ghost back to life.
- **The race to the gate:** after the last round, everyone races to the gate (8 steps). The living start 3 steps ahead,
  and every right answer is a step. First through the gate escapes.

The leader picks the chapters and 6, 9 or 12 rounds, can skip a timer, flag a question from the reveal or the results,
and download the results.

## Pages

- `/` the leader: landing, lobby, the projector, results
- `/join` students' phones
- `/submit` and `/review` this site's own question form and review dashboard (the shared bank)

## Setup

Copy `.env.example` to `.env.local` and fill in the shared Supabase project's URL and publishable key. The backend is
the `gs-game` and `gs-play` Edge Functions and the `gs_*` tables (migration `20270203120000_graveyard_shift.sql`).
