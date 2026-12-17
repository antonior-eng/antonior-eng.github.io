alter table scores drop constraint if exists scores_score_check;

alter table scores add constraint scores_score_cap check (score between 1 and 200000);
