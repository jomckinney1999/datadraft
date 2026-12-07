-- One player, one week. The grain column is what the fact test holds.

select
    player,
    team,
    position,
    cast(season as integer) as season,
    cast(week as integer) as week,
    cast(fantasy_pts as double) as fantasy_pts,
    player || '-' || season || '-' || week as player_week_key
from read_csv_auto('../../public/data/week_results.csv')
