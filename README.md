# Overlap Witness

**Did three evaluation suites cover at least 100 distinct tasks?** Each suite covers 50. Each pair shares 20, including tasks in all three. An agent that reports 150 double-counts. An agent that reports 90 has assumed the triple is empty.

Open [index.html](index.html) locally. Switch between **One short** and **Exact target**. The six reported counts stay fixed. The number of distinct tasks changes from 99 to 100. No network, IDs or installation are needed. The page works in English and Simplified Chinese.

![Synthetic boundary case](preview.png)

| Allocation | A only | B only | C only | AB only | AC only | BC only | ABC | Unique |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| One short | 19 | 19 | 19 | 11 | 11 | 11 | 9 | 99 |
| Exact target | 20 | 20 | 20 | 10 | 10 | 10 | 10 | 100 |

The attainable range is **90 to 110**. To settle the target, the data owner only needs to answer “Are at least 10 tasks in all three suites?” A claimed total of 100 fits. The counts alone cannot force it.

## Use it in an agent

1. Confirm one entity, time window and identity scheme. Each set must already be deduplicated. All pairs must include the triple.
2. Search the relevant note below and read the returned chunk at the same state root. Keep the object ID. Match the receipt to the question being answered.
3. Pass the six counts and target to [solve](src/overlap.mjs). For an unknown outcome, show the adjacent allocations in `boundary` and ask about the value of `cut`. For contradictory input, report the two binding constraints and request a recount.
4. Use `assessClaim` for a reported union. Never treat the claim as an independent population ceiling.

[Host contract and blind checks](HOST.md) gives input names, response handling and an example that forces the agent to abstain. All examples and the five notes are original synthetic material. The logic also works for overlapping ticket queues or outreach lists given exact same-scope counts.

## Try the arithmetic without installing packages

With Node.js 20+ from the repository root, run

```sh
node src/cli.mjs example.json 100
node --test tests/overlap.test.mjs
```

An independent oracle enumerates 32,768 concrete triples of subsets of five labelled items. It checks all 46,656 possible six-count vectors in 0 through 5 against this universe, including impossible inputs. A second sweep covers 29,610 bounded decisions with four items. The input limit is 10¹² per count so all arithmetic stays in exact safe integers.

## Verify the Knolo pack

The only image is [evidence/skills.v5](evidence/skills.v5). It contains five public notes. [Pin](evidence/pin.json) and [policy](evidence/policy.json) travel with it.

```text
SHA-256    551cdf8abf0e199d3f75ff3d1838b54af9be9717d8a9665db85537e686dbf6ce
stateRoot  sha256-d517ab3ffe191fb1229ae66c26cb2ce2ce9d9a6d25119628cc60d3bbd32336a6
```

If you already have Knolo CLI 6.2.11 or 6.2.13, these commands work offline.

```sh
knolo receipt verify evidence/decision.receipt.json --pack evidence/skills.v5
knolo receipt cite evidence/decision.receipt.json --pack evidence/skills.v5
```

| Search terms | Note | Redacted bundle | Checks |
| --- | --- | --- | --- |
| reporting grain | [Source](notes/scope/SKILL.md) | [Receipt](evidence/scope.receipt.json) | [Verify](evidence/scope.verify.json) · [Cite](evidence/scope.cite.json) |
| seven disjoint cells | [Source](notes/bounds/SKILL.md) | [Receipt](evidence/bounds.receipt.json) | [Verify](evidence/bounds.verify.json) · [Cite](evidence/bounds.cite.json) |
| conflicting overlap reports | [Source](notes/conflict/SKILL.md) | [Receipt](evidence/conflict.receipt.json) | [Verify](evidence/conflict.verify.json) · [Cite](evidence/conflict.cite.json) |
| minimum coverage boundary witness | [Source](notes/decision/SKILL.md) | [Receipt](evidence/decision.receipt.json) | [Verify](evidence/decision.verify.json) · [Cite](evidence/decision.cite.json) |
| compatible headline forced total | [Source](notes/claim/SKILL.md) | [Receipt](evidence/claim.receipt.json) | [Verify](evidence/claim.verify.json) · [Cite](evidence/claim.cite.json) |

For a full rebuild with the pinned npm dependencies, use a writable checkout. Only the first command needs access to the public npm registry when the packages are uncached.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify
npm run replay
```

The replay uses isolated temporary homes. It copies the five named files, builds and exports only the skills image, mounts a separate copy over stdio, checks status and pin, searches each question, reads the exact returned object, then exports, verifies and cites five fresh receipts. The shipped image and evidence stay untouched. Fresh receipt IDs, timestamps and durations vary. The image, index and policy must match.

Two negative controls matter. The official verifier rejects an altered image. A perfectly valid receipt for *bounds* still does not answer a *scope* question. The host checks that pairing independently. A receipt establishes retrieval integrity. The source truth and the decision require separate checks.

## Reproduction notes

Recorded on Windows x64 with Node.js 24.14.0, @knolo/box 0.1.4, @knolo/mcp 0.2.6, @knolo/cli 6.2.13 and @knolo/core 6.2.7. The ten stored verify and cite outputs were also checked with @knolo/cli 6.2.11 and @knolo/core 6.2.4. To rebuild the standalone HTML after a source change, run `node scripts/demo.mjs`. The HTML displays recorded outputs. Use the CLI for actual verification.

This follows the upstream [pack sharing](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [portable receipt](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) workflows. No host integration, Hub upload or external service is required.

**License** [Apache-2.0](LICENSE). The source, notes, examples and demonstration were produced and tested with OpenAI Codex. No personal records, chat transcripts or private memory are included.

