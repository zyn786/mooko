-- V2 milestone M3 (docs/v2/M3-identity-plan.md): counter staff who sign in with a name + PIN on a
-- registered device. A separate role, so every existing policy and helper (which list owner,
-- manager, staff) gives these members nothing unless V2 grants it explicitly.
-- Own migration: a new enum value can't be used in the transaction that adds it.
alter type public.member_role add value if not exists 'pin_staff';
