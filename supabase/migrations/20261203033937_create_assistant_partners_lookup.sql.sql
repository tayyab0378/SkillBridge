-- Secure lookup used by the AI assistant edge function to surface real,
-- public directory matches (teaching skills + names + avg rating) for a query.
-- SECURITY DEFINER because it aggregates feedback; authenticated-only.

CREATE OR REPLACE FUNCTION public.assistant_partners(p_query text DEFAULT '')
RETURNS TABLE (
  student_id uuid,
  full_name text,
  avatar_url text,
  university text,
  campus text,
  city text,
  learning_mode text,
  skill_id uuid,
  skill_name text,
  skill_category text,
  skill_proficiency text,
  avg_rating numeric,
  review_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH q AS (SELECT trim(coalesce(p_query, '')) AS query),
  words AS (
    SELECT w AS word FROM q, unnest(string_to_array(lower(q.query), ' ')) AS w WHERE length(w) > 2
  ),
  matched AS (
    SELECT ss.student_id, ss.skill_id, ss.proficiency
    FROM public.student_skills ss
    JOIN public.skills s ON s.id = ss.skill_id
    CROSS JOIN q
    WHERE ss.skill_type = 'teach'
      AND (
        q.query = ''
        OR s.name ILIKE '%' || q.query || '%'
        OR s.category ILIKE '%' || q.query || '%'
        OR EXISTS (
          SELECT 1 FROM words
          WHERE s.name ILIKE '%' || words.word || '%' OR s.category ILIKE '%' || words.word || '%'
        )
      )
  ),
  rated AS (
    SELECT receiver_id, round(avg(rating), 1) AS avg_rating, count(*) AS review_count
    FROM public.feedback
    GROUP BY receiver_id
  )
  SELECT p.id, p.full_name, p.avatar_url, p.university, p.campus, p.city, p.learning_mode,
         s.id, s.name, s.category, m.proficiency,
         coalesce(r.avg_rating, 0), coalesce(r.review_count, 0)
  FROM matched m
  JOIN public.profiles p ON p.id = m.student_id
  JOIN public.skills s ON s.id = m.skill_id
  LEFT JOIN rated r ON r.receiver_id = p.id
  WHERE p.id <> auth.uid()
  ORDER BY coalesce(r.review_count, 0) DESC, coalesce(r.avg_rating, 0) DESC, s.name
  LIMIT 6;
$$;

REVOKE EXECUTE ON FUNCTION public.assistant_partners(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assistant_partners(text) TO authenticated;
