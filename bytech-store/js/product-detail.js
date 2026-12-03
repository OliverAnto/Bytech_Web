(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const currency = new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC", maximumFractionDigits: 0 });
  const config = window.BYTECH_CONFIG || {};
  const DEFAULT_SOCIALS = {
    facebook: "https://www.facebook.com/share/1Cvpdcpwd8/",
    instagram: "https://www.instagram.com/bytech.cr?jplx=MTRweW5mdjZtcWw5aA==",
    tiktok: "https://www.tiktok.com/@bytech.cr?_r=1&_t=ZS-9BvOwPxh1ko",
    whatsapp: "https://wa.me/50660399665",
    youtube: ""
  };

  function text(id, value) { $(id).textContent = value ?? ""; }
  function imageList(product) {
    const list = Array.isArray(product.images) ? product.images.filter(url => typeof url === "string" && url.trim()) : [];
    const finalList = list.length ? list : (product.image ? [product.image] : []);
    return [...new Set(finalList)];
  }
  function categoryLabel(value) {
    return String(value || "Sin categoría").replaceAll("_", " ").replace(/\b\w/g, char => char.toLocaleUpperCase("es"));
  }
  function pricing(product) {
    const normal = Number(product.normal_price ?? product.price) || 0;
    const discount = product.discount_price === null || product.discount_price === undefined || product.discount_price === "" ? null : Number(product.discount_price);
    const hasDiscount = discount !== null && Number.isFinite(discount) && discount >= 0 && discount < normal;
    const current = hasDiscount ? discount : normal;
    const percentage = hasDiscount ? (Number(product.discount_percentage) || Math.round((normal - current) / normal * 100)) : 0;
    return { normal, current, hasDiscount, percentage };
  }
  function showPrice(product) {
    const values = pricing(product);
    const wrapper = $("detailPrice");
    wrapper.replaceChildren();
    if (values.hasDiscount) {
      const before = document.createElement("del");
      before.className = "detail-price-normal";
      before.textContent = currency.format(values.normal);
      const after = document.createElement("strong");
      after.className = "detail-price-current sale";
      after.textContent = currency.format(values.current);
      const badge = document.createElement("span");
      badge.className = "discount-pill detail-discount-pill";
      badge.textContent = `${values.percentage}% de descuento`;
      wrapper.append(before, after, badge);
    } else {
      const current = document.createElement("strong");
      current.className = "detail-price-current";
      current.textContent = currency.format(values.normal);
      wrapper.append(current);
    }
  }
  function setGallery(images, title) {
    const main = $("detailMainImage");
    const thumbnails = $("detailThumbnails");
    thumbnails.replaceChildren();
    if (!images.length) {
      main.classList.add("hidden");
      const noImage = document.createElement("div");
      noImage.className = "detail-no-image";
      noImage.textContent = "BYTECH";
      $("detailMainImage").parentElement.appendChild(noImage);
      return;
    }
    main.classList.remove("hidden");
    main.src = images[0];
    main.alt = `${title} - imagen 1`;
    images.forEach((url, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `detail-thumbnail${index === 0 ? " active" : ""}`;
      button.setAttribute("aria-label", `Ver imagen ${index + 1} de ${images.length}`);
      const img = document.createElement("img");
      img.src = url;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => button.remove();
      button.appendChild(img);
      button.addEventListener("click", () => {
        main.src = url;
        main.alt = `${title} - imagen ${index + 1}`;
        thumbnails.querySelectorAll(".detail-thumbnail").forEach(node => node.classList.remove("active"));
        button.classList.add("active");
      });
      thumbnails.appendChild(button);
    });
    main.onerror = () => {
      main.classList.add("hidden");
      thumbnails.replaceChildren();
      const noImage = document.createElement("div");
      noImage.className = "detail-no-image";
      noImage.textContent = "Imagen no disponible";
      main.parentElement.appendChild(noImage);
    };
  }
  let socialLinks = { ...DEFAULT_SOCIALS };

  async function loadSocials(client) {
    let links = { ...DEFAULT_SOCIALS };
    try {
      const { data, error } = await client.from("store_settings").select("value").eq("key", "social_links").maybeSingle();
      if (!error && data?.value) links = { ...links, ...JSON.parse(data.value) };
    } catch (error) {
      console.warn("No se pudieron cargar las redes sociales.", error);
    }
    socialLinks = links;
    const container = $("socialLinks");
    Object.entries(links).forEach(([key, value]) => {
      const anchor = container?.querySelector(`[data-social="${key}"]`);
      if (!anchor) return;
      const url = typeof value === "string" && /^https:\/\//i.test(value.trim()) ? value.trim() : "";
      anchor.href = url || "#";
      anchor.hidden = !url;
      anchor.tabIndex = url ? 0 : -1;
    });
  }
  function setError(message) {
    $("detailLoading").classList.add("hidden");
    $("productDetail").classList.add("hidden");
    $("detailError").textContent = message;
    $("detailError").classList.remove("hidden");
  }
  function renderProduct(product) {
    const images = imageList(product);
    text("detailBrand", product.brand || "BYTECH");
    text("detailCategory", categoryLabel(product.category));
    text("detailTitle", product.title || "Producto");
    text("detailSubtitle", product.subtitle || "");
    text("detailDescription", product.description || "No hay una descripción adicional para este producto.");
    text("detailIdentifier", `Identificador: ${product.slug}`);
    const badge = $("detailBadge");
    if (product.badge) {
      badge.textContent = product.badge;
      badge.classList.remove("hidden");
    } else badge.classList.add("hidden");

    const stock = Number(product.stock) || 0;
    text("detailStock", stock > 0 ? `${stock} unidades disponibles` : "Actualmente agotado");
    $("detailStock").classList.toggle("out", stock <= 0);
    showPrice(product);
    setGallery(images, product.title || "Producto Bytech");

    const features = Array.isArray(product.features) ? product.features : [];
    const list = $("detailFeatures");
    list.replaceChildren();
    features.forEach(feature => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = feature.title || "Detalle";
      const span = document.createElement("span");
      span.textContent = feature.text || "";
      li.append(strong, span);
      list.appendChild(li);
    });
    $("detailFeaturesSection").classList.toggle("hidden", features.length === 0);

    const number = String(config.WHATSAPP_NUMBER || "50660399665").replace(/\D/g, "");
    const price = pricing(product);
    const baseMessage = String(product.whatsapp_text || `Hola, quiero consultar por ${product.title}`).trim();
    const message = `${baseMessage} (ID ${product.slug}). Precio: ${currency.format(price.current)}.`;
    const configuredWhatsapp = String(socialLinks.whatsapp || "").trim();
    let whatsappUrl = `https://wa.me/${number}`;
    try {
      if (configuredWhatsapp) whatsappUrl = configuredWhatsapp;
      const wa = new URL(whatsappUrl);
      wa.searchParams.set("text", message);
      whatsappUrl = wa.toString();
    } catch { /* Se conserva el enlace de WhatsApp derivado del número configurado. */ }
    $("detailWhatsapp").href = whatsappUrl;
    document.title = `${product.title} | Bytech Costa Rica`;
    $("detailLoading").classList.add("hidden");
    $("detailError").classList.add("hidden");
    $("productDetail").classList.remove("hidden");
  }

  async function init() {
    const slug = new URLSearchParams(window.location.search).get("slug");
    if (!slug) return setError("No se indicó el identificador del producto. Volvé al catálogo y seleccioná un producto.");
    try {
      const db = window.getBytechSupabase();
      await Promise.all([window.loadBytechBranding?.(db), loadSocials(db)]);
      const { data, error } = await db.from("products")
        .select("id,slug,title,brand,category,price,normal_price,discount_price,discount_percentage,stock,status,badge,subtitle,description,image,images,whatsapp_text,features")
        .eq("slug", slug)
        .eq("status", "active")
        .maybeSingle();
      if (error) throw error;
      if (!data) return setError("No encontramos ese producto. Puede que haya sido retirado o que el enlace ya no esté disponible.");
      renderProduct(data);
    } catch (error) {
      console.error("Error cargando detalle del producto:", error);
      setError(error.message || "No se pudo cargar el producto. Revisá la conexión e intentá nuevamente.");
    }
  }

  $("detailYear").textContent = String(new Date().getFullYear());
  init();
})();
