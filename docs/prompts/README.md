# Implementation Prompt Library

Execute prompts one phase at a time. Inspect repository state before each phase. Start with Master Prompt and Phase 00. Review/approve architecture before coding. Require real implementation, build/lint where available, documentation and a progress update for each phase. Use feature branches and PR review where practical.

- [Master Prompt](master.md)
- [Phases 00–06](phases-00-06.md)
- [Phases 07–13](phases-07-13.md)
- [Phases 14–21](phases-14-21.md)

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

Routine work should be autonomous. Ask the owner only for credentials, destructive actions, paid services, deployment/publication, significant architecture changes, or genuine ambiguity. Never claim checks passed unless they were run.
