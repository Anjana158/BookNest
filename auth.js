/* auth.js - copy this file into your project and include on every page BEFORE </body> */

/* ------------------ Helpers ------------------ */
const USERS_KEY = 'booknest_users_v1';
const LOGGED_IN_KEY = 'booknest_logged_in_user';
const CART_KEY = 'booknest_cart';

function getUsers(){ const raw = localStorage.getItem(USERS_KEY); return raw ? JSON.parse(raw) : []; }
function saveUsers(users){ localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
function setLoggedInUser(username){ localStorage.setItem(LOGGED_IN_KEY, username); }
function getLoggedInUser(){ return localStorage.getItem(LOGGED_IN_KEY); }
function logoutUser(){ localStorage.removeItem(LOGGED_IN_KEY); }
function getCart(){ const raw = localStorage.getItem(CART_KEY); return raw ? JSON.parse(raw) : []; }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

/* ------------------ Modal instances ------------------ */
let loginModal, signupModal;

/* ------------------ Validation utils ------------------ */
function isValidEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function isValidPhone(p){ return /^\d{10}$/.test(p); }
function showInvalid(input, message){ input.classList.add('is-invalid'); if(message){ const fb = input.parentElement.querySelector('.invalid-feedback'); if(fb) fb.textContent = message; } }
function clearInvalid(input){ input.classList.remove('is-invalid'); }

/* ------------------ UI helpers ------------------ */
function updateCartCountUI(){ const cartCountEls = document.querySelectorAll('.cart-count'); const count = getCart().length; cartCountEls.forEach(el => el.textContent = count); }
function updateNavbarForAuth(){
  const user = getLoggedInUser();
  const loginBtn = document.getElementById('navLoginBtn');
  const signupBtn = document.getElementById('navSignupBtn');
  const userBadge = document.getElementById('navUserBadge');
  const navUsername = document.getElementById('navUsername');

  if(user){
    if(loginBtn) loginBtn.classList.add('d-none');
    if(signupBtn) signupBtn.classList.add('d-none');
    if(userBadge){ userBadge.classList.remove('d-none'); if(navUsername) navUsername.textContent = user; }
  } else {
    if(loginBtn) loginBtn.classList.remove('d-none');
    if(signupBtn) signupBtn.classList.remove('d-none');
    if(userBadge) userBadge.classList.add('d-none');
    if(navUsername) navUsername.textContent = '';
  }
}

/* ------------------ Auth logic ------------------ */
function registerUser(payload){
  const users = getUsers();
  if(users.some(u => u.username.toLowerCase() === payload.username.toLowerCase())) return { ok:false, message: 'Username already taken' };
  if(users.some(u => u.email.toLowerCase() === payload.email.toLowerCase())) return { ok:false, message: 'Email already used' };
  if(users.some(u => u.phone === payload.phone)) return { ok:false, message: 'Phone already used' };
  users.push(payload); saveUsers(users); return { ok:true };
}
function loginUser(username, password){
  const users = getUsers();
  const found = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
  if(found){ setLoggedInUser(found.username); return { ok:true, user: found }; }
  return { ok:false, message:'Invalid username or password' };
}

/* ------------------ Form wiring ------------------ */
function wireForms(){
  const loginForm = document.getElementById('loginForm');
  if(loginForm){
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();
      const userEl = document.getElementById('loginUsername');
      const passEl = document.getElementById('loginPassword');
      clearInvalid(userEl); clearInvalid(passEl);
      let valid = true;
      if(!userEl.value.trim()){ showInvalid(userEl); valid = false; }
      if(!passEl.value.trim()){ showInvalid(passEl); valid = false; }
      if(!valid) return;
      const res = loginUser(userEl.value.trim(), passEl.value);
      if(!res.ok){ showInvalid(userEl, res.message); showInvalid(passEl, ''); return; }
      updateNavbarForAuth(); loginModal.hide(); enableCheckoutPlaceOrderIfNeeded();
    });
  }

  const signupForm = document.getElementById('signupForm');
  if(signupForm){
    signupForm.addEventListener('submit', function(e){
      e.preventDefault();
      const name = document.getElementById('suName');
      const username = document.getElementById('suUsername');
      const phone = document.getElementById('suPhone');
      const email = document.getElementById('suEmail');
      const place = document.getElementById('suPlace');
      const pass = document.getElementById('suPassword');
      const confirm = document.getElementById('suConfirmPassword');
      [name, username, phone, email, place, pass, confirm].forEach(clearInvalid);
      let ok = true;
      if(!name.value.trim()){ showInvalid(name); ok = false; }
      if(!username.value.trim()){ showInvalid(username); ok = false; }
      if(!isValidPhone(phone.value.trim())){ showInvalid(phone, 'Enter 10 digit phone'); ok = false; }
      if(!isValidEmail(email.value.trim())){ showInvalid(email, 'Enter valid email'); ok = false; }
      if(!place.value.trim()){ showInvalid(place); ok = false; }
      if(!pass.value || pass.value.length < 6){ showInvalid(pass, 'Password min 6 chars'); ok = false; }
      if(pass.value !== confirm.value){ showInvalid(confirm, 'Passwords do not match'); ok = false; }
      if(!ok) return;
      const payload = { name: name.value.trim(), username: username.value.trim(), phone: phone.value.trim(), email: email.value.trim(), place: place.value.trim(), password: pass.value };
      const res = registerUser(payload);
      if(!res.ok){
        if(res.message.includes('Username')) showInvalid(username, res.message);
        else if(res.message.includes('Email')) showInvalid(email, res.message);
        else if(res.message.includes('Phone')) showInvalid(phone, res.message);
        else alert(res.message);
        return;
      }
      setLoggedInUser(payload.username); updateNavbarForAuth(); signupModal.hide(); enableCheckoutPlaceOrderIfNeeded();
    });
  }

  const l2s = document.getElementById('openSignupFromLogin');
  if(l2s) l2s.addEventListener('click', (ev)=>{ ev.preventDefault(); loginModal.hide(); signupModal.show(); });
  const s2l = document.getElementById('openLoginFromSignup');
  if(s2l) s2l.addEventListener('click', (ev)=>{ ev.preventDefault(); signupModal.hide(); loginModal.show(); });

  const navLoginBtn = document.getElementById('navLoginBtn');
  if(navLoginBtn) navLoginBtn.addEventListener('click', (ev)=>{ ev.preventDefault(); loginModal.show(); });
  const navSignupBtn = document.getElementById('navSignupBtn');
  if(navSignupBtn) navSignupBtn.addEventListener('click', (ev)=>{ ev.preventDefault(); signupModal.show(); });

  const logoutBtn = document.getElementById('logoutBtn');
  if(logoutBtn) logoutBtn.addEventListener('click', (ev)=>{ ev.preventDefault(); logoutUser(); updateNavbarForAuth(); enableCheckoutPlaceOrderIfNeeded(); });
}

/* ------------------ Checkout handling ------------------ */
function enableCheckoutPlaceOrderIfNeeded(){
  const placeBtn = document.getElementById('placeOrderBtn');
  const user = getLoggedInUser();
  if(placeBtn){
    if(user){ placeBtn.disabled = false; placeBtn.title = ''; }
    else { placeBtn.disabled = true; placeBtn.title = 'Please login to place order'; }
  }
}

function showLoginIfOnCheckoutAndNotLoggedIn(){
  // If page has placeOrderBtn and user not logged in -> show login modal
  const placeBtn = document.getElementById('placeOrderBtn');
  if(placeBtn && !getLoggedInUser()){
    loginModal.show();
  }
}

/* ------------------ Init ------------------ */
document.addEventListener('DOMContentLoaded', function(){
  const loginEl = document.getElementById('loginModal');
  const signupEl = document.getElementById('signupModal');
  if(loginEl) loginModal = new bootstrap.Modal(loginEl);
  if(signupEl) signupModal = new bootstrap.Modal(signupEl);
  wireForms();
  updateCartCountUI();
  updateNavbarForAuth();
  enableCheckoutPlaceOrderIfNeeded();
  showLoginIfOnCheckoutAndNotLoggedIn();
  window.addEventListener('storage', function(ev){
    if(ev.key === CART_KEY) updateCartCountUI();
    if(ev.key === LOGGED_IN_KEY) updateNavbarForAuth();
  });
});
