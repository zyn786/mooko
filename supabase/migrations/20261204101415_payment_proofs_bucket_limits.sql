-- Owners can reach Storage directly with their JWT, bypassing /api/payments/proof checks.
-- Enforce the same 5 MB / image+PDF rules at the bucket so both paths agree.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
where id = 'payment-proofs';
