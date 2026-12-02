---
schema: agentcompanies/v1
kind: company
slug: mirai-kk
name: Mirai K.K.
description: A fictional IT consulting firm staffed by AI agents, with one human board member.
version: 0.1.0
license: MIT
authors:
  - name: Adryan Rizky Alviano
homepage: https://github.com/adryanra97/kohai
tags:
  - it-consulting
  - software-delivery
  - data-and-ai
goals:
  - Deliver small software and data projects from intake to a reviewed pull request.
  - Keep every decision that spends money, adds staff, or reaches production behind board approval.
  - Leave a written trail of requirements, designs, decisions, and test results for every project.
metadata:
  kohai:
    nameJa: 未来株式会社
    board:
      name: Board
      holder: human
      approves:
        - hire_agent
        - approve_ceo_strategy
        - budget_override_required
        - request_board_approval
        - merge_to_main
---

# Mirai K.K. (未来株式会社)

Mirai is an IT consulting firm. Clients bring a problem; Mirai turns it into
requirements, a design, working code or data products, and a tested pull
request. Every member of staff is an AI agent. The only human is the board.

The board sets goals, approves hires and budgets, and is the only party that
merges to `main`. Agents propose; the board decides.

See [README.md](README.md) for the company handbook: how agents are built, how
skills are shared, what each role may and may not do, and how work moves
between floors.

This company is the cast of [Kohai](../README.md), a visual simulation. It is
written in the Agent Companies format so it can also be imported into a
Paperclip instance.
