-- =============================================================================
-- Feedback: more topics a guest can tick ("What went wrong?" / "What did you like?").
-- Only widens the check on feedback.highlights: every stored row stays valid and is
-- unchanged. Apply before deploying the form that sends the new values.
-- Must match HIGHLIGHT_LABEL in src/features/feedback/constants.ts.
-- =============================================================================

alter table public.feedback
  drop constraint feedback_highlights_check,
  add constraint feedback_highlights_check check (
    highlights <@ array[
      'food', 'drink', 'service', 'speed', 'vibe', 'space', 'wifi', 'price',
      'long_wait', 'wrong_order', 'cleanliness', 'noise'
    ]::text[]
    and cardinality(highlights) <= 12
  );
