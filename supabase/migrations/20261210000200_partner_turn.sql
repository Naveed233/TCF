-- V2: quota kind for the AI conversation partner.
alter table public.ai_usage drop constraint ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check
  check (kind in ('grade-writing', 'grade-speaking', 'examiner-turn', 'transcribe', 'listening-audio', 'partner-turn'));
