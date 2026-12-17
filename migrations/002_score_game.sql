alter table scores add column if not exists game text not null default 'snooze-dash';

alter table scores add constraint scores_game_known check (game in ('snooze-dash', 'grok-made-me-late'));

create index if not exists scores_game_rank on scores (game, score desc, created_at asc);
