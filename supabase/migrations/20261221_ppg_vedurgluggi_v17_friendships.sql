-- Veðurgluggi v17: one friendship row per undirected pair.
-- Deduplicates reverse duplicates, then enforces uniqueness on (least, greatest).

with ranked as (
  select
    id,
    row_number() over (
      partition by least(requester_id, addressee_id), greatest(requester_id, addressee_id)
      order by
        case status when 'accepted' then 0 when 'pending' then 1 else 2 end,
        created_at asc,
        id asc
    ) as keep_rank
  from public.ppg_friendships
)
delete from public.ppg_friendships f
using ranked r
where f.id = r.id
  and r.keep_rank > 1;

create unique index if not exists ppg_friendships_undirected_pair_idx
  on public.ppg_friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );
