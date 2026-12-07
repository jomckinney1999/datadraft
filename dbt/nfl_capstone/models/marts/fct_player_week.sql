-- One row per player-week, with the one game that team played that week.
--
-- The join is season, week, and "this team was home or away". A second
-- match doubles the row. player_week_key is tested unique so that shows
-- up here instead of in a total downstream.

with weeks as (

    select * from {{ ref('stg_week_results') }}

),

games as (

    select * from {{ ref('stg_games') }}

)

select
    w.player_week_key,
    w.player,
    w.team,
    w.position,
    w.season,
    w.week,
    w.fantasy_pts,
    g.game_id,
    case when g.home_team = w.team then g.away_team else g.home_team end as opponent

from weeks w
left join games g
  on g.season = w.season
 and g.week = w.week
 and (g.home_team = w.team or g.away_team = w.team)
