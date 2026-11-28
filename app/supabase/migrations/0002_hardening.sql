-- One notification per channel per case: a repeated escalation can't send twice.
create unique index if not exists notifications_once on notifications (submission_id, channel);
