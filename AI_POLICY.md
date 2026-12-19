<!--
SPDX-FileCopyrightText: 2026 FreeCAD Developers
SPDX-FileCopyrightText: 2026 lang-msdax contributors
SPDX-License-Identifier: CC-BY-4.0
-->

# AI Policy — lang-msdax

> **Attribution and license.** This document is a shortened and adapted derivative of the [FreeCAD AI Policy](https://github.com/FreeCAD/FreeCAD/blob/main/AI_POLICY.md) (SPDX-FileCopyrightText: 2026 FreeCAD Developers), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
> Changes: condensed for the small scale of `lang-msdax` and adapted to its contribution workflow. This derivative is distributed under **CC BY 4.0** as well.

With AI's growing impact on open source projects, this policy sets out the core values guiding decisions about AI in `lang-msdax`: **put people first**, while **acknowledging the concerns**, and enforce **contributions with humans in the driver seat**.

We expect from our contributors:

- submissions they fully understand, have thoroughly reviewed and tested,
- disclosure of AI assistance (see below),
- comments and descriptions written by the contributors themselves.

## Concerns we acknowledge

- **Privilege:** concentration of AI capabilities in large organizations, and bias in datasets and outputs.
- **Environmental:** land use, carbon footprint and water use of large data centers.
- **Copyright:** potential violations in training data acquisition, and the difficulty of claiming copyright on raw generative-AI output.
- **Societal:** exploited content-moderation workers, effects on learning processes.
- **Open source projects:** high volume of low-quality AI-generated PRs, and increased burden on reviewers and maintainers.

Where feasible, prefer frugal and fully open AI alternatives.

## Humans in the driver seat

`lang-msdax` is made by humans, for humans. Every contribution must have a human behind the wheel throughout the whole process: someone who can take responsibility for the contribution, understands how the code works, and presents it personally — not through AI tools.

We therefore **may not accept pull requests with clearly AI-generated code, commit messages, PR descriptions, or responses to reviewer feedback**. This will depend on the developper's availability. However, fully AI-generated responses in PR will lead to PR rejection and considered as a lack of respect.

## Concrete measures

### Disclosure

Mention the AI assistance used in the PR description (in natural language) and with a git trailer in commit messages:

```
Assisted-by: [Model-Family] ([Version/ID])
```

Example: `Assisted-by: gemini-2.5-pro (rev-1)`

### Responsibility

State in the PR description that the PR is not unverified AI output and that you take responsibility for it, including the PR description, comments and commit messages. Don't worry about perfect English — if you use machine translation, add the original text too.

---

*This policy is a CC BY 4.0 derivative work of the FreeCAD AI Policy; see the attribution notice above. Original: https://github.com/FreeCAD/FreeCAD/blob/main/AI_POLICY.md*
*The modifications in this policy were proofread by mistral-5-nano.*