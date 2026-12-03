(() => {
  "use strict";

  function showLogo(img, logoUrl) {
    const fallback = img.parentElement?.querySelector(".brand-copy");
    const reveal = () => {
      img.classList.remove("hidden");
      if (fallback) fallback.classList.add("hidden");
    };
    const useFallback = () => {
      img.classList.add("hidden");
      if (fallback) fallback.classList.remove("hidden");
    };

    // Registrar los eventos antes de asignar src evita perder la carga desde caché.
    img.addEventListener("load", reveal, { once: true });
    img.addEventListener("error", useFallback, { once: true });
    img.alt = "Bytech Costa Rica";
    img.src = logoUrl;

    // Algunos navegadores completan la carga inmediatamente si la imagen está en caché.
    if (img.complete && img.naturalWidth > 0) reveal();
  }

  async function loadBytechBranding(client) {
    if (!client) return "";

    try {
      const { data, error } = await client
        .from("store_settings")
        .select("value")
        .eq("key", "logo_url")
        .maybeSingle();

      if (error) throw error;
      const logoUrl = String(data?.value || "").trim();

      if (!logoUrl) {
        document.querySelectorAll("[data-brand-logo]").forEach(img => {
          img.classList.add("hidden");
          const fallback = img.parentElement?.querySelector(".brand-copy");
          if (fallback) fallback.classList.remove("hidden");
        });
        return "";
      }

      document.querySelectorAll("[data-brand-logo]").forEach(img => showLogo(img, logoUrl));

      const favicon = document.querySelector("[data-brand-favicon]");
      if (favicon) {
        favicon.href = logoUrl;
      }

      return logoUrl;
    } catch (error) {
      console.warn("No fue posible cargar el logo de Bytech:", error.message || error);
      document.querySelectorAll("[data-brand-logo]").forEach(img => {
        img.classList.add("hidden");
        const fallback = img.parentElement?.querySelector(".brand-copy");
        if (fallback) fallback.classList.remove("hidden");
      });
      return "";
    }
  }

  window.loadBytechBranding = loadBytechBranding;

  // Carga el logo por separado del catálogo: un error al cargar productos no bloquea la marca.
  async function autoLoadBranding() {
    if (typeof window.getBytechSupabase !== "function") return;
    try {
      const client = window.getBytechSupabase();
      await loadBytechBranding(client);
    } catch (error) {
      console.warn("No se pudo iniciar la carga del logo:", error.message || error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoLoadBranding, { once: true });
  } else {
    autoLoadBranding();
  }
})();
