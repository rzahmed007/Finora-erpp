-- ============================================================================
-- FINORA — Remove Automatic Default Category Creation for New Users
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, mobile_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.phone, NEW.raw_user_meta_data->>'mobile_number')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id, currency, date_format, theme)
  VALUES (NEW.id, 'INR', 'DD/MM/YYYY', 'light')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_module_access (user_id, module_type)
  VALUES (NEW.id, 'home')
  ON CONFLICT (user_id, module_type) DO NOTHING;

  RETURN NEW;
END;
$$;
