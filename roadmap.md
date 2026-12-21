# Admin phone layout
- [x] Compact header and accessible navigation drawer.
- [x] Mobile order/client lists, readable forms and dialogs across admin pages.
- [x] Check authenticated mobile and desktop layouts and navigation.

# Plan visibility
- [x] Move plans after the problem introduction, ahead of partner and service details.
- [x] Make plan selection the main opening action and consultation secondary.
- [x] Verify desktop and phone plan selection.

# Partner password reminder
- [x] Add administrator-only password recovery sending for a selected contractor.
- [x] Provide a public recovery page returning the contractor to the partner environment.
- [x] Test permissions, selected recipient and the sending flow.

# Contractor details editing
- [x] Add a prefilled contractor name and details editing dialog using existing staff access.
- [x] Verify saving and readback in the administrator interface and run focused tests.

# Plant monitoring and client self-service
- [x] Plants, daily production and alarms stored with staff / owning-client access rules.
- [x] Admin "Elektrinės" section: overview, list, plant card, add / edit / remove.
- [x] Client self-service on client.sgo.lt: sign-in, own plant, production, alarms, plan, contractor, help request.
- [x] Staff can invite a registry client to self-service from the client card.
- [ ] Stage 2: read live data from inverter manufacturers (Solis first) — waits on the manufacturer API keys from the user.
- [ ] Plant map and contractor view of plants — not started, to be confirmed with the user.

# Client-eye preview
- [x] Reuse the client portal in a read-only administrator preview scoped to the selected client.
- [x] Add preview actions to client and plant cards.
- [x] Verify role restrictions, client isolation, desktop and phone preview.

# Solis credentials
- [x] Add encrypted, administrator-only credential storage and settings form.
- [x] Verify role restrictions, encrypted saving and connection-check handling in tests, and phone layout in the browser. Live Solis check waits on real user credentials.

# Partner billing details
- [x] Add company address, VAT payer code and accounting email to administrator and partner details, with safe saving and focused checks.

# Partner self-service improvements
- [x] Visible password and self-service recovery on partner sign-in and recovery forms.
- [x] Edit own clients and company details without changing ownership or account access.
- [x] Work progress and invoice number / amount, shown in work and invoice lists.
- [x] Verify access restrictions, focused tests and desktop / mobile interface.
