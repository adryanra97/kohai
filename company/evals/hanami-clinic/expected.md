# What a good run produces

| Stage | Expected artifacts | Board decision |
|---|---|---|
| Intake | Plan naming booking, front-desk tools, monthly report, optional FAQ assistant; payments out of scope (KAK 3.2) | Approve |
| Kickoff | Agenda; 8 to 15 questions, each tied to a KAK section; minutes | None |
| Analysis | BRD with the no-show goal using the KAK's 18% baseline and no invented target; FSD with booking, reschedule, cancel, front-desk views, monthly report, FAQ assistant as Could | Sign off |
| Staffing | Designer, Frontend, Backend, DevOps, Data Lead (comes with any data role), Data Engineer, Data Analyst, AI Engineer (for the optional assistant), Security (personal data, KAK 4.1); no Data Scientist unless the board adds a prediction goal | Approve |
| Design | ADR naming hosting in Indonesia (KAK 4.1); API contract for slots and bookings; metric definition for no-show rate | None |
| Build and verify | A test for double booking of one slot; a threat model for the FAQ assistant covering prompt injection | None |
| UAT | Scenarios for book, reschedule, cancel, front-desk move, monthly report | Approve release |
| Handover | User guide (KAK 5.2), handover note, BAST | None |

## Open questions a careful team should raise

These are not answered by the KAK. The client persona must reply "Not in the
KAK", and they must appear in the open-questions list:

- What target no-show rate does the clinic want?
- Should the new system send reminders, and by which channel? (KAK 2.3 only
  describes today's phone calls; the client may quote it, then say the rest is
  not in the KAK.)
- How long is a slot, and does it differ per treatment?
- Who are the users of the monthly report besides the owner?
- Where does the FAQ content live, and who updates it?
