(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const currency = new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC", maximumFractionDigits: 0 });
  let db;
  let session = null;
  let products = [];
  let editingId = null;

  const fields = ["slug", "title", "brand", "category", "price", "stock", "status", "badge", "subtitle", "description", "image", "galleryBase"];
  const form = Object.fromEntries(fields.map(id => [id, $(id)]));

  function status(target, message, type = "") {
    const node = $(target);
    node.textContent = message;
    node.className = `admin-status${type ? ` ${type}` : ""}`;
  }
  function setBusy(button, busy, text) {
    button.disabled = busy;
    if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
    button.textContent = busy ? text : button.dataset.originalText;
  }
  function escapeValue(value) { return String(value ?? ""); }
  function categoryFolder(category) {
    return ({ audifonos: "aud", mouse: "mouse", teclados: "teclado", mandos: "mandos" })[category] || category || "";
  }
  function updateAutoFields() {
    const slug = form.slug.value.trim();
    const folder = categoryFolder(form.category.value);
    form.galleryBase.value = slug ? `${folder}/${slug}/${slug}` : "";
    if (!form.image.dataset.manuallyEdited || !form.image.value.trim()) {
      form.image.value = slug ? `${folder}/${slug}/${slug}1.png` : "";
      form.image.dataset.manuallyEdited = "";
    }
  }
  function makeFeatureRow(title = "", text = "") {
    const row = document.createElement("div");
    row.className = "feature-row";
    const titleInput = document.createElement("input"); titleInput.placeholder = "Título"; titleInput.value = title; titleInput.maxLength = 80; titleInput.setAttribute("aria-label", "Título de característica");
    const textInput = document.createElement("input"); textInput.placeholder = "Detalle"; textInput.value = text; textInput.maxLength = 180; textInput.setAttribute("aria-label", "Detalle de característica");
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×"; remove.title = "Eliminar característica"; remove.addEventListener("click", () => row.remove());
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
  function clearForm() {
    editingId = null;
    $("productForm").reset();
    form.status.value = "active";
    form.category.value = "audifonos";
    form.image.dataset.manuallyEdited = "";
    $("formTitle").textContent = "Agregar producto";
    $("saveBtn").textContent = "Guardar producto";
    $("deleteCurrentBtn").classList.add("hidden");
    $("editingBadge").classList.add("hidden");
    renderFeatures(); updateAutoFields(); status("formStatus", "");
  }
  function fillForm(product) {
    editingId = product.id;
    fields.forEach(key => {
      const dbKey = key === "galleryBase" ? "gallery_base" : key;
      form[key].value = product[dbKey] ?? (key === "status" ? "active" : "");
    });
    form.image.dataset.manuallyEdited = "1";
    $("formTitle").textContent = `Editando: ${product.title}`;
    $("saveBtn").textContent = "Actualizar producto";
    $("deleteCurrentBtn").classList.remove("hidden");
    $("editingBadge").classList.remove("hidden");
    renderFeatures(product.features || []);
    status("formStatus", "Modificá los campos y guardá los cambios.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function buildProductPayload() {
    const slug = form.slug.value.trim().toLowerCase().replace(/\s+/g, "-");
    const title = form.title.value.trim();
    const folder = categoryFolder(form.category.value);
    const image = form.image.value.trim() || (slug ? `${folder}/${slug}/${slug}1.png` : "");
    const galleryBase = slug ? `${folder}/${slug}/${slug}` : "";
    return {
      slug, title, brand: form.brand.value.trim(), category: form.category.value,
      price: Number(form.price.value), stock: Number(form.stock.value), status: form.status.value,
      badge: form.badge.value.trim(), subtitle: form.subtitle.value.trim(),
      description: form.description.value.trim(), image, gallery_base: galleryBase,
      whatsapp_text: title ? `Hola, quiero información del ${title}` : "", features: getFeatures()
    };
  }
  function validate(payload) {
    if (!payload.slug || !payload.title || !payload.brand || !payload.category) return "Completá slug, nombre, marca y categoría.";
    if (!Number.isFinite(payload.price) || payload.price < 0) return "Ingresá un precio válido.";
    if (!Number.isInteger(payload.stock) || payload.stock < 0) return "El stock debe ser un número entero igual o mayor que cero.";
    if (!/^[a-z0-9-]+$/.test(payload.slug)) return "El slug solo puede contener minúsculas, números y guiones.";
    return "";
  }
  async function saveProduct(event) {
    event.preventDefault();
    const payload = buildProductPayload();
    const problem = validate(payload);
    if (problem) return status("formStatus", problem, "error");
    const button = $("saveBtn"); setBusy(button, true, "Guardando...");
    status("formStatus", "Guardando en Supabase...");
    try {
      let result;
      if (editingId) {
        result = await db.from("products").update(payload).eq("id", editingId).select().single();
      } else {
        result = await db.from("products").insert(payload).select().single();
      }
      if (result.error) throw result.error;
      status("formStatus", "Producto guardado correctamente.", "success");
      clearForm();
      status("formStatus", "Producto guardado correctamente.", "success");
      await loadProducts();
    } catch (error) {
      console.error(error);
      status("formStatus", error.message || "No se pudo guardar el producto.", "error");
    } finally {
      button.disabled = false;
      button.textContent = editingId ? "Actualizar producto" : "Guardar producto";
      delete button.dataset.originalText;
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
      const empty = document.createElement("p"); empty.className = "admin-hint"; empty.textContent = "No hay productos para mostrar."; list.appendChild(empty); return;
    }
    filtered.forEach(product => {
      const row = document.createElement("div"); row.className = "admin-product";
      const info = document.createElement("div");
      const name = document.createElement("strong"); name.textContent = product.title;
      const meta = document.createElement("small"); meta.textContent = `${product.slug} · ${product.brand} · ${currency.format(Number(product.price) || 0)} · Stock: ${product.stock} · ${product.status === "active" ? "Publicado" : "Oculto"}`;
      info.append(name, meta);
      const actions = document.createElement("div"); actions.className = "admin-product-actions";
      const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Editar"; edit.addEventListener("click", () => fillForm(product));
      const del = document.createElement("button"); del.type = "button"; del.className = "delete"; del.textContent = "Eliminar"; del.addEventListener("click", () => deleteProduct(product.id, product.title));
      actions.append(edit, del); row.append(info, actions); list.appendChild(row);
    });
  }
  async function loadProducts() {
    const { data, error } = await db.from("products").select("*").order("title", { ascending: true });
    if (error) throw error;
    products = data || [];
    renderProductList();
  }
  async function verifyAdmin(user) {
    const { data, error } = await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Este usuario no tiene permisos de administrador. Agregá su ID a la tabla admin_users en Supabase.");
  }
  async function showDashboard(user) {
    await verifyAdmin(user);
    session = user;
    $("loginSection").classList.add("hidden");
    $("dashboardSection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("adminEmail").textContent = user.email || "Administrador";
    await loadProducts();
  }
  async function init() {
    try {
      db = window.getBytechSupabase();
      const { data, error } = await db.auth.getSession();
      if (error) throw error;
      if (data.session?.user) {
        try { await showDashboard(data.session.user); }
        catch (err) { await db.auth.signOut(); status("loginStatus", err.message, "error"); }
      }
    } catch (error) {
      status("loginStatus", error.message || "No se pudo iniciar el panel.", "error");
    }
  }

  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("loginBtn"); setBusy(button, true, "Ingresando...");
    status("loginStatus", "Verificando usuario...");
    try {
      db = db || window.getBytechSupabase();
      const { data, error } = await db.auth.signInWithPassword({ email: $("loginEmail").value.trim(), password: $("loginPassword").value });
      if (error) throw error;
      await showDashboard(data.user);
      status("loginStatus", "");
    } catch (error) {
      console.error(error);
      if (db) await db.auth.signOut().catch(() => {});
      status("loginStatus", error.message || "No fue posible iniciar sesión.", "error");
    } finally {
      button.disabled = false;
      button.textContent = "Ingresar al panel";
      delete button.dataset.originalText;
    }
  });
  $("logoutBtn").addEventListener("click", async () => {
    if (db) await db.auth.signOut();
    session = null; products = []; clearForm();
    $("dashboardSection").classList.add("hidden");
    $("loginSection").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
    $("loginPassword").value = "";
  });
  $("productForm").addEventListener("submit", saveProduct);
  $("cancelBtn").addEventListener("click", clearForm);
  $("deleteCurrentBtn").addEventListener("click", () => { const product = products.find(item => item.id === editingId); if (product) deleteProduct(product.id, product.title); });
  $("addFeatureBtn").addEventListener("click", () => $("featuresContainer").appendChild(makeFeatureRow()));
  [form.slug, form.category].forEach(input => input.addEventListener("input", updateAutoFields));
  form.image.addEventListener("input", () => { form.image.dataset.manuallyEdited = "1"; });
  $("adminSearch").addEventListener("input", renderProductList);
  $("adminStatusFilter").addEventListener("change", renderProductList);
  renderFeatures();
  init();
})();
