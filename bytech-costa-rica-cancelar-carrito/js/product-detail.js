(() => {
  "use strict";

  const currency = new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC", maximumFractionDigits: 0 });
  const config = window.BYTECH_CONFIG || {};
  const DEFAULT_SOCIALS = {
    facebook: "https://www.facebook.com/share/1Cvpdcpwd8/",
    instagram: "https://www.instagram.com/bytech.cr?jplx=MTRweW5mdjZtcWw5aA==",
    tiktok: "https://www.tiktok.com/@bytech.cr?_r=1&_t=ZS-9BvOwPxh1ko",
    whatsapp: "https://wa.me/50660399665",
    youtube: ""
  };
  const CART_KEY = "bytech_cart_v2";
  const $ = id => document.getElementById(id);
  let currentProduct = null;

  function text(id, value) { $(id).textContent = value ?? ""; }
  function readCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(value) ? value.filter(item => item && item.slug && Number(item.qty) > 0) : [];
    } catch {
      return [];
    }
  }
  function writeCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent("bytech:cart-updated", { detail: { cart } }));
      return true;
    } catch (error) {
      console.error("No se pudo guardar el carrito:", error);
      return false;
    }
  }
  function updateCartCount() {
    const count = readCart().reduce((total, item) => total + Math.max(0, Number(item.qty) || 0), 0);
    const badge = $("detailCartCount");
    const label = $("detailCartCountText");
    if (badge) badge.textContent = String(count);
    if (label) label.textContent = `(${count})`;
  }
  function addCurrentProductToCart(product) {
    const stock = Math.max(0, Number(product.stock) || 0);
    if (stock <= 0) {
      text("detailCartFeedback", "Este producto está agotado.");
      return;
    }
    const cart = readCart();
    const existing = cart.find(item => item.slug === product.slug);
    if (existing && Number(existing.qty) >= stock) {
      text("detailCartFeedback", "No hay más unidades disponibles en el inventario.");
      return;
    }
    const price = pricing(product).current;
    const image = imageList(product)[0] || product.image || "";
    if (existing) {
      existing.qty = (Number(existing.qty) || 0) + 1;
      existing.name = product.title;
      existing.price = price;
      existing.image = image;
      existing.stock = stock;
    } else {
      cart.push({ slug: product.slug, name: product.title, price, image, qty: 1, stock });
    }
    if (!writeCart(cart)) {
      text("detailCartFeedback", "No se pudo guardar el carrito. Revisá el almacenamiento del navegador.");
      return;
    }
    updateCartCount();
    text("detailCartFeedback", "¡Producto agregado al carrito!");
    const button = $("detailAddToCart");
    if (button) {
      const original = button.dataset.originalLabel || "＋ Agregar al carrito";
      button.textContent = "✓ Agregado al carrito";
      window.setTimeout(() => { button.textContent = original; }, 1500);
    }
  }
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
    currentProduct = product;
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
    const addButton = $("detailAddToCart");
    if (addButton) {
      addButton.disabled = stock <= 0;
      addButton.dataset.originalLabel = stock > 0 ? "＋ Agregar al carrito" : "Producto agotado";
      addButton.textContent = addButton.dataset.originalLabel;
    }
    updateCartCount();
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

  // Agregar al carrito no debe navegar ni volver al catálogo. La navegación
  // queda reservada para el enlace explícito "Ver carrito".
  const detailAddButton = $("detailAddToCart");
  if (detailAddButton) {
    detailAddButton.type = "button";
    detailAddButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (!currentProduct) return;
      addCurrentProductToCart(currentProduct);
    });
  }

  $("detailYear").textContent = String(new Date().getFullYear());
  updateCartCount();
  window.addEventListener("storage", event => {
    if (event.key === CART_KEY) updateCartCount();
  });
  window.addEventListener("bytech:cart-updated", updateCartCount);
  init();
})();
