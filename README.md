# Sorschpra

A daily trivia trail game. Two trails of 7 open-ended prompts a day (2 easy, 3 medium, 2 hard each, picked by date from the POOL list), plus themed packs; the less obvious your answer, the further your hiker runs toward the cabin.

Single static page: `index.html`. No build step.

Notes for later:
- Prompts and answer strengths live in the `POOL` list in `index.html`.
- The "better than X% of today's hikers" figure is simulated until scores are stored on a server.

## AI answer check
Answers that aren't on a prompt's list are sent to `/api/judge` (`netlify/functions/judge.mjs`), which asks Claude whether the answer genuinely fits the prompt and how rare it is.
To switch it on, add an `ANTHROPIC_API_KEY` environment variable in Netlify (Project configuration > Environment variables). Without it, only listed answers are accepted.
