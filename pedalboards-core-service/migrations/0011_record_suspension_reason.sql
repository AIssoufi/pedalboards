-- The reason of the suspension of a member (#333, decision E2 of docs/design/accounts/README.md):
-- the owner gives it when suspending them, and the member reads it in the email of the suspension,
-- as article 17 of the EU Digital Services Act asks. It stays while the member is suspended and
-- is erased when the owner restores them. The decision log keeps no free text (migration 0007).
ALTER TABLE users ADD COLUMN suspensionReason TEXT;
