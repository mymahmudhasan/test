import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface BrandingConfig {
  logo_url: string;
  favicon_url: string;
}

let _cache: BrandingConfig | null = null;
const _listeners: Array<(cfg: BrandingConfig) => void> = [];

async function fetchBranding() {
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("logo_url,favicon_url")
      .eq("id", 1)
      .maybeSingle();
    if (!data) return;
    const cfg: BrandingConfig = {
      logo_url: (data as any).logo_url || "",
      favicon_url: (data as any).favicon_url || "",
    };
    _cache = cfg;
    _listeners.forEach((fn) => fn(cfg));
  } catch {}
}

// Fetch once on module load
fetchBranding();

export function useBranding() {
  const [branding, setBranding] = useState<BrandingConfig | null>(_cache);

  useEffect(() => {
    if (_cache) setBranding(_cache);
    _listeners.push(setBranding);
    return () => {
      const idx = _listeners.indexOf(setBranding);
      if (idx !== -1) _listeners.splice(idx, 1);
    };
  }, []);

  return branding;
}
