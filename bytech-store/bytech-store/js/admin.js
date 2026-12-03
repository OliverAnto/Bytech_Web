(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const currency = new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC", maximumFractionDigits: 0 });
  const BUCKET = "bytech-assets";
  const MAX_PRODUCT_IMAGES = 8;
  const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
  const MAX_LOGO_SIZE = 5 * 1024 * 1024;
  const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

  let db;
  let session = null;
  let products = [];
  let editingId = null;
  let previewObjectUrls = [];
  let logoObjectUrl = "";

  const fields = ["slug", "title", "brand", "category", "price", "stock", "status", "badge", "subtitle", "description", "image", "galleryBase"];
  const form = Object.fromEntries(fields.map(id => [id, $(id)]));

  function status(target, message, type = "") {
    const node = $(target);
    if (!node) return;
    node.textContent = message;
    node.className = `admin-status${type ? ` ${type}` : ""}`;
  }

  function setBusy(button, busy, text) {
    if (busy) {
      if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = text;
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || button.textContent;
      delete button.dataset.originalText;
    }
  }

  function categoryFolder(category) {
    return ({ audifonos: "aud", mouse: "mouse", teclados: "teclado", mandos: "mandos" })[category] || category || "";
  }

  function updateAutoFields() {
    const slug = form.slug.value.trim().toLowerCase().replace(/\s+/g, "-");
    const folder = categoryFolder(form.category.value);
    form.galleryBase.value = slug ? `${folder}/${slug}/` : "";
  }

  function makeFeatureRow(title = "", text = "") {
    const row = document.createElement("div");
    row.className = "feature-row";
    const titleInput = document.createElement("input");
    titleInput.placeholder = "Título";
    titleInput.value = title;
    titleInput.maxLength = 80;
    titleInput.setAttribute("aria-label", "Título de característica");
    const textInput = document.createElement("input");
    textInput.placeholder = "Detalle";
    textInput.value = text;
    textInput.maxLength = 180;
    textInput.setAttribute("aria-label", "Detalle de característica");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Eliminar característica";
    remove.addEventListener("click", () => row.remove());
    row.append(titleInput, textInput, remove);
    return row;
  }

  function renderFeatures(features = []) {
    const container = $("featuresContainer");
    container.replaceChildren();
    const list = Array.isArray(features) && features.length ? features : [{ title: "", text: "" }];
    list.forEach(feature => container.appendChild(makeFeatureRow(feature.title || "", feature.text || "")));
  }

  function getFeatures() {
    return [...document.querySelectorAll("#featuresContainer .feature-row")]
      .map(row => ({ title: row.children[0].value.trim(), text: row.children[1].value.trim() }))
      .filter(feature => feature.title || feature.text);
  }

  function normalizedProductImages(product) {
    const images = Array.isArray(product?.images) ? product.images.filter(item => typeof item === "string" && item.trim()) : [];
    if (images.length) return images;
    return product?.image ? [product.image] : [];
  }

  function clearImagePreview() {
    previewObjectUrls.forEach(url => URL.revokeObjectURL(url));
    previewObjectUrls = [];
  }

  function renderImagePreview(items = []) {
    const container = $("productImagePreview");
    clearImagePreview();
    container.replaceChildren();
    if (!items.length) {
      const hint = document.createElement("p");
      hint.className = "admin-hint";
      hint.textContent = "Las imágenes seleccionadas aparecerán aquí.";
      container.appendChild(hint);
      return;
    }
    items.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "image-preview-item";
      const img = document.createElement("img");
      img.alt = item.name || `Imagen ${index + 1}`;
      img.src = item.url;
      if (item.local) previewObjectUrls.push(item.url);
      const name = document.createElement("span");
      name.textContent = item.name || `Imagen ${index + 1}`;
      const label = document.createElement("span");
      label.className = "cover-label";
      label.textContent = index === 0 ? "Portada" : "Galería";
      card.append(img, label, name);
      container.appendChild(card);
    });
  }

  function showExistingProductImages(product) {
    const images = normalizedProductImages(product);
    renderImagePreview(images.map((url, index) => ({ url, name: `Imagen ${index + 1}` })));
  }

  function clearForm() {
    editingId = null;
    $("productForm").reset();
    $("imageFiles").value = "";
    form.status.value = "active";
    form.category.value = "audifonos";
    $("formTitle").textContent = "Agregar producto";
    $("saveBtn").textContent = "Guardar producto";
    $("deleteCurrentBtn").classList.add("hidden");
    $("editingBadge").classList.add("hidden");
    renderFeatures();
    renderImagePreview();
    updateAutoFields();
    status("formStatus", "");
  }

  function fillForm(product) {
    editingId = product.id;
    fields.forEach(key => {
      const dbKey = key === "galleryBase" ? "gallery_base" : key;
      form[key].value = product[dbKey] ?? (key === "status" ? "active" : "");
    });
    $("imageFiles").value = "";
    $("formTitle").textContent = `Editando: ${product.title}`;
    $("saveBtn").textContent = "Actualizar producto";
    $("deleteCurrentBtn").classList.remove("hidden");
    $("editingBadge").classList.remove("hidden");
    renderFeatures(product.features || []);
    showExistingProductImages(product);
    status("formStatus", "Podés conservar las imágenes actuales o seleccionar otras para reemplazarlas.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function buildProductPayload() {
    const slug = form.slug.value.trim().toLowerCase().replace(/\s+/g, "-");
    const title = form.title.value.trim();
    const folder = categoryFolder(form.category.value);
    const image = form.image.value.trim();
    return {
      slug,
      title,
      brand: form.brand.value.trim(),
      category: form.category.value,
      price: Number(form.price.value),
      stock: Number(form.stock.value),
      status: form.status.value,
      badge: form.badge.value.trim(),
      subtitle: form.subtitle.value.trim(),
      description: form.description.value.trim(),
      image,
      gallery_base: slug ? `${folder}/${slug}/` : "",
      whatsapp_text: title ? `Hola, quiero información del ${title}` : "",
      features: getFeatures()
    };
  }

  function validateProduct(payload, files) {
    if (!payload.slug || !payload.title || !payload.brand || !payload.category) {
      return "Completá slug, nombre, marca y categoría.";
    }
    if (!Number.isFinite(payload.price) || payload.price < 0) return "Ingresá un precio válido.";
    if (!Number.isInteger(payload.stock) || payload.stock < 0) return "El stock debe ser un número entero igual o mayor que cero.";
    if (!/^[a-z0-9-]+$/.test(payload.slug)) return "El slug solo puede contener minúsculas, números y guiones.";
    if (files.length > MAX_PRODUCT_IMAGES) return `Podés seleccionar hasta ${MAX_PRODUCT_IMAGES} imágenes por producto.`;
    for (const file of files) {
      if (!IMAGE_TYPES.includes(file.type)) return `El archivo ${file.name} no es PNG, JPG o WebP.`;
      if (file.size > MAX_IMAGE_SIZE) return `La imagen ${file.name} supera los 8 MB.`;
    }
    return "";
  }

  function safeFileName(name) {
    return String(name || "imagen")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "imagen";
  }

  async function uploadProductImages(files, slug) {
    const urls = [];
    const stamp = Date.now();
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      status("formStatus", `Subiendo imagen ${index + 1} de ${files.length}...`);
      const path = `products/${slug}/${stamp}-${index + 1}-${safeFileName(file.name)}`;
      const { error } = await db.storage.from(BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });
      if (error) throw new Error(`No se pudo subir ${file.name}: ${error.message}`);
      const { data } = db.storage.from(BUCKET).getPublicUrl(path);
      if (!data?.publicUrl) throw new Error(`No se pudo obtener la URL pública de ${file.name}.`);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  async function saveProduct(event) {
    event.preventDefault();
    const payload = buildProductPayload();
    const files = [...$("imageFiles").files];
    const problem = validateProduct(payload, files);
    if (problem) return status("formStatus", problem, "error");

    const previous = editingId ? products.find(item => item.id === editingId) : null;
    const button = $("saveBtn");
    setBusy(button, true, "Guardando...");
    status("formStatus", "Preparando producto...");

    try {
      if (files.length) {
        const uploadedUrls = await uploadProductImages(files, payload.slug);
        payload.images = uploadedUrls;
        payload.image = uploadedUrls[0];
      } else if (previous) {
        const existingImages = normalizedProductImages(previous);
        if (payload.image && payload.image !== (previous.image || "")) {
          payload.images = [payload.image];
        } else {
          payload.images = existingImages;
          payload.image = previous.image || existingImages[0] || "";
        }
      } else {
        payload.images = payload.image ? [payload.image] : [];
      }

      status("formStatus", "Guardando producto en Supabase...");
      let result;
      if (editingId) {
        result = await db.from("products").update(payload).eq("id", editingId).select().single();
      } else {
        result = await db.from("products").insert(payload).select().single();
      }
      if (result.error) throw result.error;
      await loadProducts();
      clearForm();
      status("formStatus", "Producto guardado correctamente.", "success");
    } catch (error) {
      console.error(error);
      status("formStatus", error.message || "No se pudo guardar el producto.", "error");
    } finally {
      setBusy(button, false);
    }
  }

  async function deleteProduct(id, title) {
    if (!confirm(`¿Eliminar definitivamente “${title}”?`)) return;
    try {
      const { error } = await db.from("products").delete().eq("id", id);
      if (error) throw error;
      if (editingId === id) clearForm();
      await loadProducts();
      status("formStatus", "Producto eliminado.", "success");
    } catch (error) {
      status("formStatus", error.message || "No se pudo eliminar el producto.", "error");
    }
  }

  function renderProductList() {
    const list = $("adminProductList");
    const query = $("adminSearch").value.trim().toLocaleLowerCase("es");
    const filter = $("adminStatusFilter").value;
    const filtered = products.filter(product => {
      const haystack = `${product.title} ${product.slug} ${product.brand} ${product.category}`.toLocaleLowerCase("es");
      return (!query || haystack.includes(query)) && (filter === "all" || product.status === filter);
    });
    list.replaceChildren();
    $("productTotal").textContent = `${products.length} ${products.length === 1 ? "producto" : "productos"}`;
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "admin-hint";
      empty.textContent = "No hay productos para mostrar.";
      list.appendChild(empty);
      return;
    }
    filtered.forEach(product => {
      const row = document.createElement("div");
      row.className = "admin-product";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = product.title;
      const meta = document.createElement("small");
      meta.textContent = `${product.slug} · ${product.brand} · ${currency.format(Number(product.price) || 0)} · Stock: ${product.stock} · ${product.status === "active" ? "Publicado" : "Oculto"}`;
      info.append(name, meta);
      const actions = document.createElement("div");
      actions.className = "admin-product-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Editar";
      edit.addEventListener("click", () => fillForm(product));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = "Eliminar";
      del.addEventListener("click", () => deleteProduct(product.id, product.title));
      actions.append(edit, del);
      row.append(info, actions);
      list.appendChild(row);
    });
  }

  async function loadProducts() {
    const { data, error } = await db.from("products")
      .select("id, slug, title, brand, category, price, stock, status, badge, subtitle, description, image, images, gallery_base, whatsapp_text, features")
      .order("title", { ascending: true });
    if (error) throw error;
    products = data || [];
    renderProductList();
  }

  async function verifyAdmin(user) {
    const { data, error } = await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Este usuario no tiene permisos de administrador. Agregá su ID a la tabla admin_users en Supabase.");
  }

  async function loadLogoPreview() {
    const logoUrl = await window.loadBytechBranding?.(db);
    if (logoUrl) {
      $("logoPreview").src = logoUrl;
      $("logoPreview").classList.remove("hidden");
      $("logoPreviewEmpty").classList.add("hidden");
    }
  }

  async function showDashboard(user) {
    await verifyAdmin(user);
    session = user;
    $("loginSection").classList.add("hidden");
    $("requestResetSection").classList.add("hidden");
    $("changePasswordSection").classList.add("hidden");
    $("dashboardSection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("adminEmail").textContent = user.email || "Administrador";
    await loadLogoPreview();
    await loadProducts();
  }

  function showOnlyAuthSection(sectionId) {
    ["loginSection", "requestResetSection", "changePasswordSection", "dashboardSection"].forEach(id => {
      $(id).classList.toggle("hidden", id !== sectionId);
    });
    $("logoutBtn").classList.add("hidden");
  }

  function isRecoveryRedirect() {
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    return query.get("reset") === "1" || hash.get("type") === "recovery";
  }

  async function saveLogo(event) {
    event.preventDefault();
    const file = $("logoFile").files[0];
    if (!file) return status("logoStatus", "Seleccioná el archivo del logo.", "error");
    if (!IMAGE_TYPES.includes(file.type)) return status("logoStatus", "El logo debe ser PNG, JPG o WebP.", "error");
    if (file.size > MAX_LOGO_SIZE) return status("logoStatus", "El logo supera los 5 MB.", "error");

    const button = $("saveLogoBtn");
    setBusy(button, true, "Subiendo logo...");
    status("logoStatus", "Subiendo logo a Supabase Storage...");
    try {
      const path = "branding/logo";
      const { error: uploadError } = await db.storage.from(BUCKET).upload(path, file, {
        cacheControl: "0",
        upsert: true,
        contentType: file.type
      });
      if (uploadError) throw uploadError;
      const { data } = db.storage.from(BUCKET).getPublicUrl(path);
      if (!data?.publicUrl) throw new Error("No se pudo obtener la URL pública del logo.");
      const logoUrl = `${data.publicUrl}?v=${Date.now()}`;
      const { error: settingsError } = await db.from("store_settings").upsert({
        key: "logo_url",
        value: logoUrl,
        updated_at: new Date().toISOString()
      }, { onConflict: "key" });
      if (settingsError) throw settingsError;
      await loadLogoPreview();
      $("logoPreview").src = logoUrl;
      $("logoPreview").classList.remove("hidden");
      $("logoPreviewEmpty").classList.add("hidden");
      $("logoFile").value = "";
      status("logoStatus", "Logo guardado. Ya aparece en la tienda y en el administrador.", "success");
    } catch (error) {
      console.error(error);
      status("logoStatus", error.message || "No se pudo guardar el logo.", "error");
    } finally {
      setBusy(button, false);
    }
  }

  async function init() {
    try {
      db = window.getBytechSupabase();
      await loadLogoPreview();
      db.auth.onAuthStateChange((event, authSession) => {
        if (event === "PASSWORD_RECOVERY") {
          const recoveredEmail = authSession?.user?.email || "";
          if (recoveredEmail) {
            $("loginEmail").value = recoveredEmail;
            $("resetEmail").value = recoveredEmail;
          }
          showOnlyAuthSection("changePasswordSection");
        }
      });
      const { data, error } = await db.auth.getSession();
      if (error) throw error;
      if (isRecoveryRedirect() && data.session?.user) {
        const recoveredEmail = data.session.user.email || "";
        if (recoveredEmail) {
          $("loginEmail").value = recoveredEmail;
          $("resetEmail").value = recoveredEmail;
        }
        showOnlyAuthSection("changePasswordSection");
      } else if (data.session?.user) {
        try {
          await showDashboard(data.session.user);
        } catch (err) {
          await db.auth.signOut();
          status("loginStatus", err.message, "error");
        }
      }
    } catch (error) {
      status("loginStatus", error.message || "No se pudo iniciar el panel.", "error");
    }
  }

  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("loginBtn");
    setBusy(button, true, "Ingresando...");
    status("loginStatus", "Verificando usuario...");
    try {
      db = db || window.getBytechSupabase();
      const { data, error } = await db.auth.signInWithPassword({
        email: $("loginEmail").value.trim(),
        password: $("loginPassword").value
      });
      if (error) throw error;
      await showDashboard(data.user);
      status("loginStatus", "");
    } catch (error) {
      console.error(error);
      if (db) await db.auth.signOut().catch(() => {});
      status("loginStatus", error.message || "No fue posible iniciar sesión.", "error");
    } finally {
      setBusy(button, false);
    }
  });

  $("forgotPasswordBtn").addEventListener("click", () => {
    $("resetEmail").value = $("loginEmail").value.trim();
    status("resetRequestStatus", "");
    showOnlyAuthSection("requestResetSection");
  });

  $("backToLoginBtn").addEventListener("click", () => {
    status("loginStatus", "");
    showOnlyAuthSection("loginSection");
  });

  $("requestResetForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("sendResetBtn");
    setBusy(button, true, "Enviando...");
    status("resetRequestStatus", "Solicitando enlace de recuperación...");
    try {
      db = db || window.getBytechSupabase();
      const email = $("resetEmail").value.trim();
      const redirectTo = `${window.location.origin}${window.location.pathname}?reset=1`;
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      status("resetRequestStatus", "Si el correo corresponde a una cuenta registrada, recibirás un enlace para cambiar la contraseña. Revisá también Spam.", "success");
    } catch (error) {
      console.error(error);
      status("resetRequestStatus", error.message || "No se pudo enviar el enlace. Revisá la configuración de correo de Supabase.", "error");
    } finally {
      setBusy(button, false);
    }
  });

  $("changePasswordForm").addEventListener("submit", async event => {
    event.preventDefault();
    const password = $("newPassword").value;
    const confirmation = $("confirmPassword").value;
    if (password.length < 8) return status("changePasswordStatus", "La contraseña debe tener al menos 8 caracteres.", "error");
    if (password !== confirmation) return status("changePasswordStatus", "Las contraseñas no coinciden.", "error");
    const button = $("saveNewPasswordBtn");
    setBusy(button, true, "Guardando...");
    status("changePasswordStatus", "Actualizando contraseña...");
    try {
      db = db || window.getBytechSupabase();
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      await db.auth.signOut();
      $("loginEmail").value = $("resetEmail").value.trim() || $("loginEmail").value.trim();
      $("loginPassword").value = "";
      $("newPassword").value = "";
      $("confirmPassword").value = "";
      showOnlyAuthSection("loginSection");
      status("loginStatus", "Contraseña actualizada. Ya podés ingresar con tu nueva contraseña.", "success");
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (error) {
      console.error(error);
      status("changePasswordStatus", error.message || "No se pudo actualizar la contraseña. Solicitá un enlace nuevo.", "error");
    } finally {
      setBusy(button, false);
    }
  });

  $("logoutBtn").addEventListener("click", async () => {
    if (db) await db.auth.signOut();
    session = null;
    products = [];
    clearForm();
    $("dashboardSection").classList.add("hidden");
    $("loginSection").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
    $("loginPassword").value = "";
  });

  $("productForm").addEventListener("submit", saveProduct);
  $("cancelBtn").addEventListener("click", clearForm);
  $("deleteCurrentBtn").addEventListener("click", () => {
    const product = products.find(item => item.id === editingId);
    if (product) deleteProduct(product.id, product.title);
  });
  $("addFeatureBtn").addEventListener("click", () => $("featuresContainer").appendChild(makeFeatureRow()));
  [form.slug, form.category].forEach(input => input.addEventListener("input", updateAutoFields));
  $("imageFiles").addEventListener("change", event => {
    const files = [...event.target.files];
    if (!files.length) {
      const previous = editingId ? products.find(item => item.id === editingId) : null;
      if (previous) showExistingProductImages(previous);
      else renderImagePreview();
      return;
    }
    renderImagePreview(files.map(file => ({ url: URL.createObjectURL(file), name: file.name, local: true })));
  });
  $("adminSearch").addEventListener("input", renderProductList);
  $("adminStatusFilter").addEventListener("change", renderProductList);

  $("logoFile").addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) return;
    if (logoObjectUrl) URL.revokeObjectURL(logoObjectUrl);
    logoObjectUrl = URL.createObjectURL(file);
    $("logoPreview").src = logoObjectUrl;
    $("logoPreview").classList.remove("hidden");
    $("logoPreviewEmpty").classList.add("hidden");
  });
  $("logoForm").addEventListener("submit", saveLogo);

  renderFeatures();
  init();
})();
