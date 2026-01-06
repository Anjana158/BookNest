
(function () {
  /* ------------------ helpers ------------------ */
  function parsePrice(priceStr) {
    if (!priceStr) return 0;

    // remove everything except digits and dot
    const cleaned = priceStr.replace(/[^\d.]/g, "");
    return parseFloat(cleaned) || 0;
  }

  function formatPrice(num) {
    // format number as INR-like string. Simple formatting:
    return "₹ " + Math.round(num);
  }

  function getCart() {
    const raw = localStorage.getItem("booknest_cart");
    return raw ? JSON.parse(raw) : [];
  }

  function saveCart(cart) {
    localStorage.setItem("booknest_cart", JSON.stringify(cart));
    updateCartCount();
  }

  function setBuyNow(item) {
    localStorage.setItem("booknest_buyNow", JSON.stringify(item));
  }

  function getBuyNow() {
    const raw = localStorage.getItem("booknest_buyNow");
    return raw ? JSON.parse(raw) : null;
  }

  function clearBuyNow() {
    localStorage.removeItem("booknest_buyNow");
  }

  function clearCart() {
    localStorage.removeItem("booknest_cart");
    updateCartCount();
  }

  function updateCartCount() {
    const cart = getCart();
    const countEls = document.querySelectorAll(".cart-count");
    const count = cart.reduce((s, it) => s + (it.quantity || 1), 0);
    countEls.forEach(el => el.textContent = count);
  }

  function generateId(item) {
    // id based on title + author 
    const id = `${item.title}___${item.author}`.replace(/\s+/g, "_");
    return id;
  }

  /* ------------------ product - item conversion ------------------ */
  function cardToItem(cardEl, qty = 1) {
    const title = cardEl.dataset.title || cardEl.querySelector(".card-title")?.innerText || "";
    const author = cardEl.dataset.author || cardEl.dataset.author || (cardEl.querySelector(".card-text")?.innerText.replace(/^by\s*/i,"") || "");
    const image = cardEl.dataset.image || cardEl.querySelector("img")?.src || "";
    const newPrice = cardEl.dataset.newprice || cardEl.querySelector(".new-price")?.innerText || "";
    const oldPrice = cardEl.dataset.oldprice || cardEl.querySelector(".old-price")?.innerText || "";
    const offer = cardEl.dataset.offer || "";
    const description = cardEl.dataset.description || "";

    const priceNum = parsePrice(newPrice);
    const item = {
      id: generateId({title,author}),
      title: title.trim(),
      author: author.trim(),
      image,
      price: priceNum,
      priceStr: newPrice,
      oldPriceStr: oldPrice,
      offer,
      description,
      quantity: qty
    };
    return item;
  }

  /* ------------------ add to cart ------------------ */
  function addToCart(item, qty = 1) {
    const cart = getCart();
    const idx = cart.findIndex(i => i.id === item.id);
    if (idx > -1) {
      cart[idx].quantity = (cart[idx].quantity || 1) + qty;
    } else {
      item.quantity = qty;
      cart.push(item);
    }
    saveCart(cart);
  }

  /* ------------------ render cart page ------------------ */
  function renderCartPage() {
    const cartContainer = document.getElementById("cartItemsContainer");
    const emptyCartEl = document.querySelector(".empty-cart");
    const summaryValues = document.querySelectorAll(".summary-value"); // update all summary-value elements
    const checkoutBtn = document.querySelector(".checkout-btn");

    if (!cartContainer || !summaryValues.length) return;

    const cart = getCart();
    cartContainer.innerHTML = "";

    if (cart.length === 0) {
      // hide cart-items area, show empty cart
      document.querySelector(".cart-items")?.classList?.add("d-none");
      document.querySelector(".cart-summary")?.classList?.add("d-none");
      if (emptyCartEl) emptyCartEl.classList.remove("d-none");
      summaryValues.forEach(el => el.textContent = "₹ 0");
      return;
    }

    // show containers
    document.querySelector(".cart-items")?.classList?.remove("d-none");
    document.querySelector(".cart-summary")?.classList?.remove("d-none");
    if (emptyCartEl) emptyCartEl.classList.add("d-none");

    let grandTotal = 0;
    cart.forEach(item => {
      const itemTotal = (item.price || 0) * (item.quantity || 1);
      grandTotal += itemTotal;

      const itemEl = document.createElement("div");
      itemEl.className = "cart-item";
      itemEl.dataset.id = item.id;
      itemEl.innerHTML = `
        <div class="cart-item-img">
          <img src="${item.image}" alt="${item.title}">
        </div>
        <div class="cart-item-details">
          <h3>${item.title}</h3>
          <p>by ${item.author}</p>
          <div class="cart-item-actions">
            <div class="quantity-control" data-id="${item.id}">
              <button class="quantity-btn btn-decrement" data-id="${item.id}">-</button>
              <input class="quantity-input" data-id="${item.id}" type="text" value="${item.quantity}" />
              <button class="quantity-btn btn-increment" data-id="${item.id}">+</button>
            </div>
            <a href="#" class="remove-item text-danger ms-3" data-id="${item.id}"><i class="fas fa-trash-alt"></i>Remove</a>            
          </div>
        </div>
        <div class="cart-item-price">
          <div class="current-price">${formatPrice(itemTotal)}</div>
        </div>
      `;
      cartContainer.appendChild(itemEl);
    });

    // update summary values
    summaryValues.forEach(el => el.textContent = formatPrice(grandTotal));
  }

  /* ------------------ cart interactions ------------------ */
  function attachCartListeners() {
    // delegated listeners for increment/decrement/remove
    document.addEventListener("click", function (e) {
      const inc = e.target.closest(".btn-increment");
      const dec = e.target.closest(".btn-decrement");
      const remove = e.target.closest(".remove-item");
      if (inc) {
        e.preventDefault();
        const id = inc.dataset.id;
        changeQuantity(id, 1);
      } else if (dec) {
        e.preventDefault();
        const id = dec.dataset.id;
        changeQuantity(id, -1);
      } else if (remove) {
        e.preventDefault();
        const id = remove.dataset.id;
        removeFromCart(id);
      }
    });

    // input change for quantity
    document.addEventListener("input", function (e) {
      const qInput = e.target.closest(".quantity-input");
      if (qInput) {
        const id = qInput.dataset.id;
        const val = parseInt(qInput.value) || 1;
        setQuantity(id, val);
      }
    });
  }

  function changeQuantity(id, delta) {
    const cart = getCart();
    const idx = cart.findIndex(i => i.id === id);
    if (idx === -1) return;
    const newQty = Math.max(1, (cart[idx].quantity || 1) + delta);
    cart[idx].quantity = newQty;
    saveCart(cart);
    renderCartPage();
  }

  function setQuantity(id, qty) {
    const cart = getCart();
    const idx = cart.findIndex(i => i.id === id);
    if (idx === -1) return;
    cart[idx].quantity = Math.max(1, qty);
    saveCart(cart);
    renderCartPage();
  }

  function removeFromCart(id) {
    let cart = getCart();
    cart = cart.filter(i => i.id !== id);
    saveCart(cart);
    renderCartPage();
  }

  /* ------------------ bind product Add/Buy buttons ------------------ */
  function attachProductButtons() {
    // cards' add buttons -card-level
    document.querySelectorAll(".book-card .add-btn").forEach(btn => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        const card = this.closest(".book-card");
        if (!card) return;
        const item = cardToItem(card, 1);
        addToCart(item, 1);
        // give visual feedback
        this.textContent = "Added ✓";
        setTimeout(() => this.textContent = "Add to Cart", 900);
      });
    });

    // cards' buy buttons -if any directly on card
    document.querySelectorAll(".book-card .buy-btn").forEach(btn => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        const card = this.closest(".book-card");
        if (!card) return;
        const item = cardToItem(card, 1);
        // set buyNow and go to checkout with only this item
        setBuyNow(item);
        window.location.href = "checkout.html";
      });
    });

    // modal buttons -modal Add / Buy
    const modal = document.getElementById("bookModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        const addBtn = e.target.closest(".add-btn");
        const buyBtn = e.target.closest(".buy-btn");
        if (addBtn) {
          e.preventDefault();
          // modal is filled using dataset when opened 
          const title = document.getElementById("modalTitle")?.textContent || "";
          const author = (document.getElementById("modalAuthor")?.textContent || "").replace(/^by\s*/i, "");
          const image = document.getElementById("modalImage")?.src || "";
          const newPrice = document.getElementById("modalNewPrice")?.textContent || "";
          const oldPrice = document.getElementById("modalOldPrice")?.textContent || "";
          const offer = document.getElementById("modalOffer")?.textContent || "";
          const description = document.getElementById("modalDescription")?.textContent || "";

          const item = {
            id: generateId({title,author}),
            title: title.trim(),
            author: author.trim(),
            image,
            price: parsePrice(newPrice),
            priceStr: newPrice,
            oldPriceStr: oldPrice,
            offer,
            description,
            quantity: 1
          };
          addToCart(item, 1);
          // feedback
          addBtn.textContent = "Added ✓";
          setTimeout(()=> addBtn.textContent = "Add to Cart", 900);
        } else if (buyBtn) {
          e.preventDefault();
          const title = document.getElementById("modalTitle")?.textContent || "";
          const author = (document.getElementById("modalAuthor")?.textContent || "").replace(/^by\s*/i, "");
          const image = document.getElementById("modalImage")?.src || "";
          const newPrice = document.getElementById("modalNewPrice")?.textContent || "";
          const description = document.getElementById("modalDescription")?.textContent || "";

          const item = {
            id: generateId({title,author}),
            title: title.trim(),
            author: author.trim(),
            image,
            price: parsePrice(newPrice),
            priceStr: newPrice,
            oldPriceStr: "",
            offer: "",
            description,
            quantity: 1
          };
          setBuyNow(item);
          // go to checkout with only this item
          window.location.href = "checkout.html";
        }
      });
    }
  }

  /* ------------------ checkout page rendering ------------------ */
  function renderCheckoutPage() {
    // Summary container selectors in your page:
    const summaryItems = document.querySelector(".summary-items");
    const summaryValues = document.querySelectorAll(".summary-value");
    if (!summaryItems || !summaryValues.length) return;

    // If buyNow exists - show only that product; else show cart
    const buyNow = getBuyNow();
    let items = [];
    if (buyNow) {
      items = [buyNow];
    } else {
      items = getCart();
    }

    summaryItems.innerHTML = "";
    if (items.length === 0) {
      summaryItems.innerHTML = `<div class="p-3">No items to checkout.</div>`;
      summaryValues.forEach(el => el.textContent = "₹ 0");
      return;
    }

    let total = 0;
    items.forEach(it => {
      const price = (it.price || 0) * (it.quantity || 1);
      total += price;
      const div = document.createElement("div");
      div.className = "summary-item";
      div.innerHTML = `
        <div class="summary-item-img"><img src="${it.image}" alt="${it.title}"></div>
        <div class="summary-item-details">
          <h4>${it.title}</h4>
          <p>by ${it.author}</p>
          <span class="summary-item-price">${formatPrice(price)}</span>
        </div>
      `;
      summaryItems.appendChild(div);
    });

    summaryValues.forEach(el => el.textContent = formatPrice(total));
  }

  /* ------------------ place order handler ------------------ */
  function attachPlaceOrder() {
    const placeBtn = document.querySelector(".place-order-btn");
    if (!placeBtn) return;
    placeBtn.addEventListener("click", function (e) {
      e.preventDefault();
      // in a real app you would send order to server here
      alert("Order placed successfully ✅");
      // clear cart & buyNow
      clearCart();
      clearBuyNow();
      // redirect to home after placing order
      window.location.href = "index.html";
    });
  }

  /* ------------------ proceed to checkout from cart ------------------ */
  function attachProceedToCheckout() {
    const proc = document.querySelector(".checkout-btn");
    if (!proc) return;
    proc.addEventListener("click", function (e) {
      // user expects all cart items in checkout; we already persist cart in localStorage
      // simply navigate to checkout page where the cart will be loaded
      // no action needed besides navigation (default link to checkout.html)
    });
  }

  /* ------------------ init function - run on every page ------------------ */
  function init() {
    updateCartCount();
    attachProductButtons();
    attachCartListeners();

    // if this is cart page - render cart
    if (document.getElementById("cartItemsContainer")) {
      renderCartPage();
    }

    // if this is checkout page - render checkout summary & attach place order
    if (document.querySelector(".summary-items")) {
      renderCheckoutPage();
      attachPlaceOrder();
    }

    // attach proceed to checkout if button present
    attachProceedToCheckout();
  }

  // run init on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
