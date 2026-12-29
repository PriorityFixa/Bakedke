/* =========================================================
   THE SHOP: products, cart, order form and M-Pesa payment.
   Business details are in config.js, products in products.js.
========================================================= */
(() => {
    const CART_KEY = "home_bakery_cart";
    const FORM_KEY = "home_bakery_form";
    const ORDER_KEY = "home_bakery_order";   // an order still waiting for its M-Pesa answer
    const MAX_QTY = 20;                       // same limit as the Worker
    const POLL_MS = 3000;
    const POLL_FOR_MS = 120000;
    const PREVIEW = !SHOP.api;

    const $ = id => document.getElementById(id);
    const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const kes = n => "KES " + Number(n).toLocaleString("en-KE");
    const form = $("order-form");
    const dialog = $("cart");

    let areas = PREVIEW ? SHOP.previewAreas : [];
    let filter = "all";
    let pollTimer = null;
    let round = 0;              // goes up with every prompt, so a late answer about an older one is ignored
    let unsent = null;          // an order whose prompt never went out; trying again pays this one
    const chosen = new Map();   // product name -> chosen size id

    /* ---------- Storage (may be blocked in private browsing) ---------- */
    const store = {
        get(box, key, fallback) { try { return JSON.parse(window[box].getItem(key)) ?? fallback; } catch (e) { return fallback; } },
        set(box, key, value) { try { window[box].setItem(key, JSON.stringify(value)); } catch (e) { /* carry on without saving */ } },
        drop(box, key) { try { window[box].removeItem(key); } catch (e) { /* nothing saved */ } }
    };

    /* ---------- Cart: { sizeId: quantity } ---------- */
    let cart = store.get("localStorage", CART_KEY, {});

    function find(id) {
        for (const product of PRODUCTS) {
            const size = product.sizes.find(s => s.id === id);
            if (size) return { product, size };
        }
        return null;
    }

    function cleanCart() {
        for (const id of Object.keys(cart)) if (!find(id) || !(cart[id] > 0)) delete cart[id];
    }

    const lines = () => Object.entries(cart).map(([id, qty]) => ({ id, qty, ...find(id) }));
    const itemsTotal = () => lines().reduce((sum, l) => sum + l.size.price * l.qty, 0);
    const receive = () => form.elements.receive.value;
    const area = () => receive() === "delivery" ? areas.find(a => a.id === $("area").value) : null;
    const orderTotal = () => itemsTotal() + (area() ? area().fee : 0);

    function setQty(id, qty) {
        if (qty > 0) cart[id] = Math.min(qty, MAX_QTY); else delete cart[id];
        store.set("localStorage", CART_KEY, cart);
        drawBuy(id);
        drawCart();
    }

    const stepper = (id, name) => `<span class="stepper">
        <button type="button" data-less="${esc(id)}" aria-label="One less ${esc(name)}">&minus;</button>
        <b aria-live="polite">${cart[id]}</b>
        <button type="button" data-more="${esc(id)}" aria-label="One more ${esc(name)}" ${cart[id] >= MAX_QTY ? "disabled" : ""}>+</button></span>`;

    /* ---------- Product cards ---------- */
    function chosenSize(p) { return p.sizes.find(s => s.id === chosen.get(p.name)) || p.sizes[0]; }

    function buyHtml(p) {
        const s = chosenSize(p);
        return `<span class="price">${kes(s.price)}</span>` + (cart[s.id]
            ? stepper(s.id, p.name)
            : `<button type="button" class="button" data-add="${esc(s.id)}" aria-label="Add ${esc(p.name)}, ${esc(s.label)}">Add</button>`);
    }

    function cardHtml(p) {
        const i = PRODUCTS.indexOf(p);
        const sizes = p.sizes.length === 1
            ? `<div class="sizes"><span class="only">${esc(p.sizes[0].label)}</span></div>`
            : `<fieldset class="sizes" aria-label="Size of ${esc(p.name)}">${p.sizes.map(s =>
                `<label><input type="radio" name="size-${i}" value="${esc(s.id)}" ${s === chosenSize(p) ? "checked" : ""}><span>${esc(s.label)}</span></label>`).join("")}</fieldset>`;
        return `<article class="card" data-card="${i}">
            <img src="${esc(p.image)}" width="720" height="600" alt="${esc(p.name)}" loading="lazy">
            <div class="card-text"><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>${sizes}
            <div class="buy">${buyHtml(p)}</div></div></article>`;
    }

    function drawProducts() {
        const shown = CATEGORIES.filter(c => PRODUCTS.some(p => p.category === c.id));
        $("filters").innerHTML = [{ id: "all", name: "Everything" }, ...shown].map(c =>
            `<button type="button" data-filter="${c.id}" aria-pressed="${c.id === filter}">${esc(c.name)}</button>`).join("");
        $("products").innerHTML = shown.filter(c => filter === "all" || filter === c.id)
            .flatMap(c => PRODUCTS.filter(p => p.category === c.id)).map(cardHtml).join("");
    }

    /* Redraw one card's price and button, keeping the keyboard focus where it was. */
    function drawBuy(id) {
        const hit = find(id);
        const box = hit && document.querySelector(`[data-card="${PRODUCTS.indexOf(hit.product)}"] .buy`);
        if (!box) return;
        const had = box.contains(document.activeElement) ? document.activeElement.dataset : null;
        box.innerHTML = buyHtml(hit.product);
        if (had) (box.querySelector(had.less ? "[data-less]" : "[data-more]:not(:disabled)") || box.querySelector("button")).focus();
    }

    /* ---------- Cart panel ---------- */
    function drawCart() {
        cleanCart();
        const list = lines();
        const count = list.reduce((n, l) => n + l.qty, 0);
        document.querySelectorAll("[data-count]").forEach(e => { e.textContent = count; });
        document.querySelectorAll("[data-total]").forEach(e => { e.textContent = kes(itemsTotal()); });
        document.querySelector(".cart-bar").hidden = count === 0;

        const active = document.activeElement;
        const focus = $("lines").contains(active) ? { ...active.dataset } : null;
        $("lines").innerHTML = list.map(l => `<li>
            <img src="${esc(l.product.image)}" alt="">
            <div><strong>${esc(l.product.name)}</strong><small>${esc(l.size.label)}, ${kes(l.size.price)} each</small></div>
            <span class="sum">${kes(l.size.price * l.qty)}</span>
            <div class="row">${stepper(l.id, l.product.name)}<button type="button" class="remove" data-remove="${esc(l.id)}" aria-label="Remove ${esc(l.product.name)}">Remove</button></div></li>`).join("");
        if (focus) {
            const [key, id] = Object.entries(focus)[0];
            const same = [...$("lines").querySelectorAll(`[data-${key}]`)].find(b => b.dataset[key] === id && !b.disabled);
            (same || $("cart-title")).focus();
        }

        $("empty").hidden = count > 0;
        form.hidden = count === 0;
        drawForm();
    }

    function dayFromNow(days) {
        const d = new Date(Date.now() + days * 86400000);
        return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    }

    const days = n => n === 1 ? "1 day" : n + " days";

    function noticeNeeded() {
        return Math.max(0, ...lines().map(l => SHOP.noticeDays[l.product.category] || 0));
    }

    function drawForm() {
        const list = lines();
        const delivering = receive() === "delivery";
        $("delivery-fields").hidden = !delivering;
        $("cake-field").hidden = !list.some(l => l.product.category === "cakes");

        const notice = noticeNeeded();
        $("needed").min = dayFromNow(notice);
        $("needed-help").textContent = notice ? `This order needs ${days(notice)} of notice.` : "";

        const rows = [["Items", kes(itemsTotal())]];
        if (delivering) rows.push(["Delivery", area() ? kes(area().fee) : "Choose an area"]);
        $("totals").innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("") +
            `<div class="all"><dt>Total</dt><dd>${kes(orderTotal())}</dd></div>`;
        $("pay").textContent = `Pay ${kes(orderTotal())} with M-Pesa`;
    }

    function drawAreas() {
        const current = $("area").value;
        $("area").innerHTML = `<option value="">Choose your area</option>` +
            areas.map(a => `<option value="${esc(a.id)}">${esc(a.name)}, ${kes(a.fee)}</option>`).join("");
        if (areas.some(a => a.id === current)) $("area").value = current;
        // No areas set up: pickup only.
        form.querySelector("[value=delivery]").closest("label").hidden = areas.length === 0;
        if (!areas.length) form.elements.receive.value = "pickup";
    }

    function openCart() {
        if (!dialog.open) dialog.showModal();
        $("cart-title").focus();
    }

    /* ---------- Checking the form ---------- */
    function normalPhone(v) {
        let p = String(v).replace(/[^\d]/g, "");
        if (p.startsWith("0")) p = "254" + p.slice(1);
        else if (/^[17]\d{8}$/.test(p)) p = "254" + p;
        return /^254[17]\d{8}$/.test(p) ? p : "";
    }

    function firstProblem() {
        if (receive() === "delivery") {
            if (!area()) return ["area", "Choose your delivery area."];
            if (!$("address").value.trim()) return ["address", "Add your delivery address."];
        }
        if (!$("needed").value) return ["needed", "Choose the date you need your order."];
        if ($("needed").value < $("needed").min) return ["needed", `Choose a later date. This order needs ${days(noticeNeeded())} of notice.`];
        if (!$("name").value.trim()) return ["name", "Add your name."];
        if (!normalPhone($("phone").value)) return ["phone", "Check the M-Pesa number. It should look like 0712 345 678."];
        return null;
    }

    function showError(text, field) {
        form.querySelectorAll("[aria-invalid]").forEach(e => { e.removeAttribute("aria-invalid"); e.removeAttribute("aria-describedby"); });
        $("form-error").textContent = text;
        if (field) {
            $(field).setAttribute("aria-invalid", "true");
            $(field).setAttribute("aria-describedby", "form-error");
            $(field).focus();
        } else if (text) $("form-error").scrollIntoView({ block: "center" });
    }

    /* ---------- Paying ---------- */
    async function call(path, body) {
        const res = await fetch(SHOP.api + path, body
            ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
            : { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            const err = new Error(data.error || "Something went wrong. Please try again.");
            err.fromShop = true;
            err.code = data.code;
            err.status = res.status;
            err.pendingOrderId = data.pendingOrderId;
            throw err;
        }
        return data;
    }

    async function submit(event) {
        event.preventDefault();
        if ($("pay").disabled) return;
        const problem = firstProblem();
        if (problem) return showError(problem[1], problem[0]);
        showError("");
        $("pay").disabled = true;
        $("pay").textContent = "Sending the request…";

        const phone = normalPhone($("phone").value);
        const shown = orderTotal();
        const waiting = { phone: "0" + phone.slice(3), total: shown, at: Date.now() };
        try {
            if (PREVIEW) {
                showWaiting(waiting);
                pollTimer = setTimeout(() => showPaid(null), 3500);
                return;
            }
            const details = {
                customer: {
                    name: $("name").value.trim(), phone, receive: receive(),
                    location: receive() === "delivery" ? $("address").value.trim() : ""
                },
                deliveryArea: receive() === "delivery" ? $("area").value : "",
                neededOn: $("needed").value,
                cakeText: $("cake-field").hidden ? "" : $("cake-text").value.trim(),
                items: lines().map(l => ({ id: l.id, quantity: l.qty }))
            };
            const key = JSON.stringify(details);
            if (unsent && unsent.key === key) return await askPrompt(unsent);
            const made = await call("/orders", details);
            // The Worker sets the price. Never ask for a different amount than the one on screen.
            if (made.order.total !== shown) {
                await loadPrices();
                throw Object.assign(new Error("Our prices have just changed. Check the new total, then pay."), { fromShop: true });
            }
            await askPrompt({ ...waiting, id: made.orderId, key });
        } catch (e) {
            showError(e.fromShop ? e.message : "We couldn't reach the shop, so no M-Pesa request was sent. Check your internet connection and try again.");
        } finally {
            $("pay").disabled = false;
            drawForm();
        }
    }

    /* Ask for the M-Pesa prompt. The order is saved first: if the connection drops here, the prompt may
       still reach the phone, so this order is checked before anyone can pay again. */
    async function askPrompt(order) {
        clearTimeout(pollTimer);
        round++;
        order.at = order.askedAt = Date.now();
        order.unsure = true;
        unsent = order;
        store.set("localStorage", ORDER_KEY, order);
        try {
            await call("/payments/mpesa", { orderId: order.id, amount: order.total, phone: normalPhone(order.phone) });
            order.unsure = false;
        } catch (e) {
            const sameOrder = e.code === "ALREADY_PAID" || (e.code === "PROMPT_PENDING" && e.pendingOrderId === order.id);
            if (sameOrder) order.unsure = false;
            else if (e.fromShop && e.code !== "PROMPT_UNSURE" && e.status !== 500) {
                store.drop("localStorage", ORDER_KEY);   // a clear no: nothing was sent
                throw e;
            }
            order.askedAt = Date.now();
        }
        store.set("localStorage", ORDER_KEY, order);
        showWaiting(order);
        poll(order);
    }

    /* True only when the Worker says no prompt was requested, and a slow request has had time to arrive. */
    function nothingSent(r, order) {
        if (r.payment || !order.askedAt) return false;
        const waited = Date.now() - order.askedAt;
        return r.promptAsked === false ? waited > 15000 : r.promptAsked === undefined && waited > 90000;
    }

    async function poll(order) {
        clearTimeout(pollTimer);
        const mine = round;
        let r = null;
        try { r = await call("/orders/status?orderId=" + encodeURIComponent(order.id)); }
        catch (e) { /* A failed check says nothing about the payment, so keep waiting. */ }
        if (mine !== round) return;
        if (r) {
            if (r.paymentStatus === "PAID") return showPaid(r.payment && r.payment.mpesaReceiptNumber);
            if (r.paymentStatus === "FAILED") return showFailed(r.payment && r.payment.resultDescription);
            if (nothingSent(r, order)) return showNotSent();
            if (order.unsure && r.payment) { order.unsure = false; showWaiting(order); }
        }
        clearTimeout(pollTimer);
        if (Date.now() - order.at > POLL_FOR_MS) return showSlow(order);
        pollTimer = setTimeout(() => poll(order), POLL_MS);
    }

    async function sendAgain(order) {
        // Safe: it's the same order, and the Worker checks the first prompt with Safaricom before sending another.
        try { await askPrompt(order); }
        catch (e) { backToCart(); showError(e.message); }
    }

    /* ---------- Payment messages ---------- */
    const ICON = {
        phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
        tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        stop: '<path d="M12 7v6M12 17h.01"/>'
    };

    function showStatus(icon, title, paragraphs, button, onClick, wait, second, onSecond) {
        $("step-cart").hidden = true;
        $("step-status").hidden = false;
        $("cart-title").textContent = "Your order";
        $("step-status").innerHTML = `<div class="mark ${wait ? "wait" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg></div>
            <h3>${esc(title)}</h3>${paragraphs.filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("")}` +
            (button ? `<button type="button" class="button">${esc(button)}</button>` : "") +
            (second ? `<p><button type="button" class="again">${esc(second)}</button></p>` : "");
        const buttons = $("step-status").querySelectorAll("button");
        if (button) buttons[0].addEventListener("click", onClick);
        if (second) buttons[1].addEventListener("click", onSecond);
        openCart();
        dialog.scrollTop = 0;
    }

    function backToCart() {
        clearTimeout(pollTimer);
        $("step-status").hidden = true;
        $("step-cart").hidden = false;
        $("cart-title").textContent = "Your cart";
        drawCart();
    }

    const showWaiting = o => o.unsure ? showStatus("phone", "Your connection dropped",
        [`We're checking whether the M-Pesa request for ${kes(o.total)} reached ${o.phone}. If it's on your phone, you can enter your PIN. Don't pay twice.`,
         "Keep this page open."], "", null, true)
        : showStatus("phone", "Check your phone",
        [PREVIEW ? `In the live shop, an M-Pesa request for ${kes(o.total)} now appears on ${o.phone}.`
                 : `We sent an M-Pesa request for ${kes(o.total)} to ${o.phone}. Enter your PIN to pay.`,
         "Keep this page open. It updates when the payment goes through."], "", null, true);

    function showPaid(receipt) {
        store.drop("localStorage", ORDER_KEY);
        unsent = null;
        const when = $("needed").value;
        const pickup = receive() === "pickup";
        cart = {};
        store.set("localStorage", CART_KEY, cart);
        $("cake-text").value = "";
        saveForm();
        drawProducts();
        const date = when ? new Date(when + "T12:00:00Z").toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : "";
        showStatus("tick", PREVIEW ? "This is the paid screen" : "Payment received, thank you",
            [PREVIEW ? "Preview only: no order was placed and no money was taken." : "Your order is confirmed.",
             date && `${pickup ? "Pickup" : "Delivery"}: ${date}.`, receipt && `M-Pesa receipt: ${receipt}`, pickup && SHOP.pickup],
            "Back to the shop", () => { backToCart(); dialog.close(); });
        drawCart();
    }

    function showNotSent() {
        store.drop("localStorage", ORDER_KEY);   // "unsent" stays, so trying again pays this same order
        showStatus("stop", "The M-Pesa request wasn't sent",
            ["Your connection dropped before we could ask M-Pesa. You have not been charged.", "Your cart is still here, so you can try again."], "Back to my cart", backToCart);
    }

    function showFailed(why) {
        store.drop("localStorage", ORDER_KEY);
        unsent = null;
        showStatus("stop", "The payment didn't go through",
            [why && `M-Pesa says: ${why}`, "Your cart is still here, so you can try again."], "Back to my cart", backToCart);
    }

    const showSlow = o => showStatus("phone", "Still waiting for M-Pesa",
        ["If you entered your PIN and got an M-Pesa message, don't pay again. Press Check again.",
         `Order number: ${o.id}`], "Check again", () => { o.at = Date.now(); showWaiting(o); poll(o); },
        false, "No request came? Send it again", () => sendAgain(o));

    /* ---------- Current prices and delivery areas from the Worker ---------- */
    async function loadPrices() {
        if (PREVIEW) return;
        try {
            const data = await call("/catalogue");
            const live = new Map(data.items.map(i => [i.id, i]));
            for (let i = PRODUCTS.length - 1; i >= 0; i--) {
                const p = PRODUCTS[i];
                p.sizes = p.sizes.filter(s => {
                    const item = live.get(s.id);
                    if (!item) console.warn("Not in the Worker's CATALOGUE, so hidden:", s.id);
                    if (item) s.price = item.price;
                    return item && item.active;
                });
                if (!p.sizes.length) PRODUCTS.splice(i, 1);
            }
            areas = data.deliveryAreas || [];
        } catch (e) {
            console.warn("Could not load current prices, showing the saved ones:", e);
        }
        drawAreas();
        drawProducts();
        drawCart();
    }

    /* ---------- Remember what was typed, until the page is closed ---------- */
    const FIELDS = ["area", "address", "needed", "cake-text", "name", "phone"];
    function saveForm() {
        store.set("sessionStorage", FORM_KEY, { receive: receive(), ...Object.fromEntries(FIELDS.map(f => [f, $(f).value])) });
    }
    function restoreForm() {
        const saved = store.get("sessionStorage", FORM_KEY, {});
        FIELDS.forEach(f => { if (saved[f]) $(f).value = saved[f]; });
        if (saved.receive === "delivery") form.elements.receive.value = "delivery";
    }

    /* ---------- Clicks ---------- */
    document.addEventListener("click", e => {
        const b = e.target.closest("button");
        if (!b) return;
        const d = b.dataset;
        if (d.add) setQty(d.add, 1);
        else if (d.more) setQty(d.more, (cart[d.more] || 0) + 1);
        else if (d.less) setQty(d.less, (cart[d.less] || 0) - 1);
        else if (d.remove) setQty(d.remove, 0);
        else if (d.filter) {
            filter = d.filter;
            drawProducts();
            document.querySelector(`[data-filter="${filter}"]`).focus();
        } else if ("openCart" in d) openCart();
    });
    $("products").addEventListener("change", e => {
        const p = PRODUCTS[e.target.closest(".card").dataset.card];
        chosen.set(p.name, e.target.value);
        drawBuy(e.target.value);
    });
    form.addEventListener("input", () => { drawForm(); saveForm(); });
    form.addEventListener("submit", submit);
    $("close-cart").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });   // the dark area outside

    /* ---------- Start ---------- */
    document.querySelectorAll("[data-shop-name]").forEach(e => { e.textContent = SHOP.name; });
    $("town").textContent = SHOP.town;
    $("pickup-text").textContent = SHOP.pickup;
    $("notice-text").textContent = `Cakes need ${days(SHOP.noticeDays.cakes)} of notice, everything else ${days(SHOP.noticeDays.bread)}. Choose your date and pickup or delivery.`;
    $("preview-bar").hidden = !PREVIEW;
    document.querySelectorAll("[data-whatsapp]").forEach(a => {
        a.hidden = !SHOP.whatsapp;
        a.href = "https://wa.me/" + SHOP.whatsapp;
    });
    drawAreas();
    drawProducts();
    restoreForm();
    drawCart();
    loadPrices().then(() => {
        restoreForm();
        drawForm();
        // Reloaded while a payment was waiting (common on phones): pick it up again.
        const waiting = store.get("localStorage", ORDER_KEY, null);
        if (!PREVIEW && waiting && waiting.id) {
            showWaiting(waiting);
            poll(waiting);
        }
    });
})();
