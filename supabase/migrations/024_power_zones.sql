-- Add a power zone to every stored workout segment.
--
-- Why: segments carried only target_hr_zone, derived from % FTP with the
-- heart-rate boundaries (55/75/85/92/97), so threshold work at 95% FTP showed
-- as VO2max. Power zones use their own % FTP levels from
-- packages/shared/power-zones.json; heart-rate zones stay for live and recorded
-- heart rate only.
--
-- target_hr_zone is left untouched so app builds that predate power zones
-- keep their colours. Segments without target_intensity get null.

update public.workouts w
set segments = (
  select jsonb_agg(
    seg || jsonb_build_object(
      'target_power_zone',
      case
        when jsonb_typeof(seg->'target_intensity') is distinct from 'number' then null
        when (seg->>'target_intensity')::numeric >= 121 then 6
        when (seg->>'target_intensity')::numeric >= 106 then 5
        when (seg->>'target_intensity')::numeric >= 91 then 4
        when (seg->>'target_intensity')::numeric >= 76 then 3
        when (seg->>'target_intensity')::numeric >= 56 then 2
        else 1
      end
    )
    order by ord
  )
  from jsonb_array_elements(w.segments) with ordinality as t(seg, ord)
)
where jsonb_typeof(w.segments) = 'array'
  and jsonb_array_length(w.segments) > 0;
