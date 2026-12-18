# prompt.md: reusable prompts

Copy a prompt, fill in the `<angle brackets>` and paste it into Claude Code from the `portfolio` folder. The rules live in `CLAUDE.md`, so prompts do not repeat them.

## Master prompt (works for anything)

```
Read CLAUDE.md and docs/PLAN.md. You are the Supervisor.

Task: <what you want, in one or two sentences>
Task ID or department: <e.g. SC-2, or "you decide">
Must include: <details that matter>
Leave alone: <anything that must not change>
Done when: <how I will judge it>

First tell me which agents will work on this and which files they will touch.
Ask me about anything unclear. Once I approve, run the agents concurrently,
then show me the result and stop.
```

## Start Wave 0 (setup)

```
Read CLAUDE.md and docs/PLAN.md. You are the Supervisor.
Run Wave 0 only: set up the project, write the contracts in src/types
and create the stub files. Show me the result and stop.
```

## Run all departments at once (Wave 1)

```
Read CLAUDE.md and docs/PLAN.md. You are the Supervisor.
Start design-lead, hero-lead, sections-lead and quality-lead concurrently for Wave 1.
Each lead starts its own subagents concurrently.
As each department finishes, show me its report and wait for my approval.
Do not hold up the other departments while you wait.
```

## Run one department

```
Read CLAUDE.md and docs/PLAN.md. You are the Supervisor.
Start <design-lead | hero-lead | sections-lead | quality-lead> for <task IDs or "all its Wave 1 tasks">.
No other department may change anything.
Show me its report and stop.
```

## Run one subagent

```
Read CLAUDE.md. You are the Supervisor.
Give <task ID> to <agent name> only: <what you want>.
Nothing outside that agent's paths may change.
```

## Change something already approved

```
Read CLAUDE.md. You are the Supervisor.
I want to change: <what, and where on the page>
From: <how it is now>
To: <how it should be>
I approve this one change. Keep everything else exactly as it is.
```

## Fix a bug

```
Read CLAUDE.md. You are the Supervisor.
Problem: <what goes wrong>
Where: <page or section, device, browser>
Steps to see it: <1, 2, 3>
Expected: <what should happen>
Find the cause and tell me which agent owns the file. Then have that agent fix it and prove it.
```

## Answer an override request

```
Override request from <agent> for <file>: <APPROVED | REFUSED>.
Limits: <e.g. "only the padding", or "none">
```

## Add my content

```
Read CLAUDE.md. You are the Supervisor.
Give this to content-agent. Use my wording and fix only spelling and grammar.
<paste project details, bio, services or testimonials>
List anything still missing.
```
