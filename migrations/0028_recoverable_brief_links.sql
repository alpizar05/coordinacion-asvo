-- Preserve existing digest-only links. No backfill, mail, token generation or revocation.
alter table outing_brief_links add column token_encrypted text;
