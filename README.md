# AI Evaluation & Failure Testing Demo

**A good answer isn't the same as a working system.**

An AI assistant can produce a beautifully written response and still fail the business process if it sends the response twice, bypasses approval or continues after a person takes over. Testing needs to look beyond the wording.

## Try it

Requires Node.js (no packages, credentials, AI account or network calls).

```bash
node workflow_checks.js
```

The script executes synthetic event sequences against a deliberately unguarded send loop and a guarded state simulation. It compares observed send counts and final states against expected results. The additional tests exercise a stricter policy that requires explicit authorization or approval bound to a specific draft.

| Compared policy | Expected outcomes matched |
| --- | ---: |
| Unguarded comparison | 3/8 |
| Guarded state simulation | 8/8 |

Nine additional checks of the stricter policy matched their expected outcomes, including approval for the wrong draft, reapproval after a human takeover, duplicate transmission, and explicit direct-send authorization. Results reproduced December 18, 2026. Assertions exit nonzero if the guarded or extended checks fail.

## Why this matters

- Check the actual state and action, not simply whether the reply reads well.
- Establish an expected outcome before running a check.
- Make incorrect actions visible and reproduce them.
- Validate the improvement and retain regression tests.

The original `evaluation_demo.js` remains as an illustrative set of authored examples. Its displayed pass/fail fields were not runtime observations. Use `workflow_checks.js` for executable evaluation.

## Scope and limits

This is an AI-assisted educational prototype using deterministic, deliberately selected synthetic events. The unguarded comparison is a purpose-built teaching example, not an observed historical production baseline. The state model is in-memory and sequential; it does not establish behavior under real concurrency, persistence, authentication, delivery failures, or production conditions. No actual messages are sent. No real model accuracy, business savings or deployed results are claimed.

See the companion [human-in-the-loop decision demo](https://github.com/robertevanstech/human-in-the-loop-ai-demo) for routing checks.

No private product code, prompts, client records or credentials are included.
