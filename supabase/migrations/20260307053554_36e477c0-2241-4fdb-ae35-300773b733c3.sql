UPDATE public.tournaments
SET cover_image_url = CASE game
  WHEN 'EA SPORTS FC™ 25' THEN 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-fc25.webp'
  WHEN 'Tekken 8' THEN 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-tekken8.png'
  WHEN 'Valorant 1v1' THEN 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/storage/v1/object/public/tournament-covers/defaults%2Fcover-valorant.jpg'
  ELSE cover_image_url
END
WHERE cover_image_url IS NULL OR cover_image_url = '';