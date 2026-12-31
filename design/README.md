# Agency designs

- `agency-v1/`: the agency's static HTML/CSS as delivered (snapshot 11 Dec 2026). Never edit it.
  When they send an update, copy it to `agency-v2/` and diff the two folders to see
  exactly what changed, then apply only those changes to `apps/web`.
- `agency-v2/`: the mobile pass (received 31 Dec 2026), copied without their `.github/` tooling folder.
  Never edit it. Plan: `docs/ui-migration/mobile-v2-plan.md`.
