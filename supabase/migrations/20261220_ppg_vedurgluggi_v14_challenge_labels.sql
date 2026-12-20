-- Show user-facing takeoff names in starter challenge descriptions.
update public.ppg_challenges
set description = 'Lengsta flug í km frá Hafrafelli. Gildir bæði Hafrafell 1 og Hafrafell 3.'
where slug = 'hafrafell-lengsta-vika';

update public.ppg_challenges
set description = 'Lengsti flugtími í mínútum frá Hafrafelli. Gildir bæði Hafrafell 1 og Hafrafell 3.'
where slug = 'hafrafell-timi-vika';
