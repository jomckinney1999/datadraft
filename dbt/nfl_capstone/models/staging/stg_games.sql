-- One game. The fact joins a player-week to the game his team played.

select
    game_id,
    cast(season as integer) as season,
    cast(week as integer) as week,
    gameday as game_date,
    weekday,
    home_team,
    away_team,
    cast(home_score as integer) as home_score,
    cast(away_score as integer) as away_score,
    roof,
    surface,
    cast(temp as integer) as temperature
from read_csv_auto('../../public/data/games.csv')
