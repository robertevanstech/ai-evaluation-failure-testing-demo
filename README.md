# Human-in-the-Loop AI Demo

**The goal isn't to build another chatbot. It's to help people trust AI with the right kind of work.**

An assistant that answers every request isn't necessarily helpful. If it lacks context, reliable information or authority, the right next step might be to ask a question, prepare work for review or hand control to a person.

## Try it

Requires Node.js (no packages, credentials, AI account or network calls).

```bash
node workflow_checks.js
```

The script runs the original keyword router and a context-aware policy against the same 12 deliberately selected synthetic scenarios. Each result includes the message, supplied context, expected action and both observed actions. It also checks five additional edge cases. A failed guarded assertion exits nonzero.

## What testing revealed

| Compared policy | Expected outcomes matched |
| --- | ---: |
| Original keyword router | 6/12 |
| Context-aware policy | 12/12 |

Five additional edge cases also matched their expected outcomes. Results reproduced December 18, 2026.

One example: “What about that one?” originally resulted in an automatic response. When the subject is not identified, the revised policy asks for clarification rather than guessing.

The policy distinguishes four outcomes:

- **Respond:** known subject, reliable information, and appropriate authority.
- **Clarify:** missing context that could be resolved without full handoff.
- **Request review:** a known request needs verification or human approval.
- **Hand off:** a person is requested or authority is missing.

The original `decision_demo.js` is retained unchanged as a reproducible baseline, not the recommended policy. Run it separately to see the initial examples.

## What this establishes (and what it doesn't)

This is a deterministic, AI-assisted educational prototype, not an LLM, production integration or automated classifier. Context flags are explicitly supplied by synthetic fixtures. The checks don't establish model accuracy, generalization, actual efficiency gains or production safety. In a real deployment, context provenance, permissions, data freshness, human review and operational controls need their own validation.

See the companion [workflow evaluation demo](https://github.com/robertevanstech/ai-evaluation-failure-testing-demo) for state and approval testing.

No private product code, prompts, client records or credentials are included.
