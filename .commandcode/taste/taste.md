## Workflow & Communication
- Prefers work delivered incrementally in phases: one module/phase per response, with the module's purpose explained before the code, and no moving on until the current step is implemented and tested. Confidence: 0.8
- Prefers that unclear requirements be raised as questions instead of guessed — explicitly does not want functionality invented for undocumented screens/behaviors. Confidence: 0.75

## Coding Style
- Prefers strict layered separation (Controller → Service → Validation → Model) with controllers holding no business logic, plus separate route and middleware files and a consistent JSON response envelope (`success`/`message`/`data` or `errors`). Confidence: 0.75
