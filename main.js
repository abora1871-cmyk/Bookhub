// ==============================================================
// LIVE DATABASE SETUP (Optional - For Sharing Across Phones)
// 1. Go to https://google.com -> Create Free Project
// 2. Create "Realtime Database" in Test Mode
// 3. Paste your database URL below (e.g. "https://firebaseio.com")
// ==============================================================
const FIREBASE_DB_URL = ""; 

let currentCategory = 'All';
let selectedBookIndex = null;
let coins = Number(localStorage.getItem('bookCoins')) || 10;

let books = JSON.parse(localStorage.getItem('oldBooksV4')) || [
  {
    id: "sample1",
    title: "Organic Chemistry Easy Notes Class 12",
    category: "Competitive",
    condition: "Like New",
    mrp: 450,
    price: 140,
    seller: "Rohan (Jorhat)",
    phone: "919876543210",
    photos: [
      "https://unsplash.com",
      "https://unsplash.com"
    ]
  },
  {
    id: "sample2",
    title: "NCERT Science Class 10 Textbook",
    category: "School",
    condition: "Good (Light Notes)",
    mrp: 220,
    price: 85,
    seller: "Priya (Raraiyah)",
    phone: "919876543210",
    photos: [
      "https://unsplash.com"
    ]
  },
  {
    id: "sample3",
    title: "RD Sharma Mathematics Class 10",
    category: "School",
    condition: "Like New",
    mrp: 520,
    price: 190,
    seller: "Ankit",
    phone: "919876543210",
    photos: [
      "https://unsplash.com"
    ]
  },
  {
    id: "sample4",
    title: "The Alchemist - Paulo Coelho",
    category: "Novels",
    condition: "Like New",
    mrp: 350,
    price: 90,
    seller: "Sneha",
    phone: "919876543210",
    photos: [
      "https://unsplash.com"
    ]
  }
];

document.getElementById('coin-count').innerText = coins;

// Sync with Firebase if URL is added
async function loadLiveBooks() {
  if (!FIREBASE_DB_URL) {
    document.getElementById('sync-status').innerText = "📱 Local Mode";
    renderBooks();
    return;
  }
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/books.json`);
    const data = await res.json();
    if (data) {
      books = Object.keys(data).map(key => ({ firebaseKey: key, ...data[key] })).reverse();
      localStorage.setItem('oldBooksV4', JSON.stringify(books));
    }
    document.getElementById('sync-status').innerText = "🟢 Cloud Live";
  } catch (err) {
    document.getElementById('sync-status').innerText = "⚠️ Offline";
  }
  renderBooks();
}

function changeLocation() {
  const newLoc = prompt("Enter your area or city name:", document.getElementById('user-location').innerText);
  if (newLoc && newLoc.trim() !== "") {
    document.getElementById('user-location').innerText = newLoc;
  }
}

function showTab(tab) {
  const buySec = document.getElementById('buy-section');
  const sellSec = document.getElementById('sell-section');
  const navHome = document.getElementById('nav-home');
  const navSell = document.getElementById('nav-sell');

  if (tab === 'buy') {
    buySec.classList.remove('hidden');
    sellSec.classList.add('hidden');
    navHome.classList.add('active');
    navSell.classList.remove('active');
  } else {
    buySec.classList.add('hidden');
    sellSec.classList.remove('hidden');
    navHome.classList.remove('active');
    navSell.classList.add('active');
  }
  window.scrollTo(0, 0);
}

function filterCategory(category, tabEl) {
  currentCategory = category;
  if (tabEl) {
    document.querySelectorAll('.top-tab').forEach(t => t.classList.remove('active'));
    tabEl.classList.add('active');
  }
  renderBooks();
}

function resetFilters() {
  currentCategory = 'All';
  document.getElementById('search-input').value = '';
  renderBooks();
}

// Helper to compress photos so they save fast
function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 600;
        const scale = maxW / img.width;
        canvas.width = maxW;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Handle Posting a Book (Supports up to 3 photos)
document.getElementById('sell-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  const btn = document.getElementById('submit-btn');
  btn.innerText = "Uploading...";
  btn.disabled = true;

  const title = document.getElementById('book-title').value;
  const category = document.getElementById('book-category').value;
  const condition = document.getElementById('book-condition').value;
  const mrp = Number(document.getElementById('book-mrp').value);
  const price = Number(document.getElementById('book-price').value);
  const seller = document.getElementById('seller-name').value;
  const phone = document.getElementById('seller-phone').value.replace(/\D/g, '');
  const files = Array.from(document.getElementById('book-photo').files).slice(0, 3);

  const photos = [];
  for (const file of files) {
    const compressed = await compressImage(file);
    photos.push(compressed);
  }

  const newBook = {
    id: Date.now().toString(),
    title,
    category,
    condition,
    mrp,
    price,
    seller,
    phone,
    photos
  };

  if (FIREBASE_DB_URL) {
    try {
      const res = await fetch(`${FIREBASE_DB_URL}/books.json`, {
        method: 'POST',
        body: JSON.stringify(newBook)
      });
      const saved = await res.json();
      newBook.firebaseKey = saved.name;
    } catch (err) {
      alert("Saved locally (Cloud sync failed).");
    }
  }

  books.unshift(newBook);
  localStorage.setItem('oldBooksV4', JSON.stringify(books));

  coins += 10;
  localStorage.setItem('bookCoins', coins);
  document.getElementById('coin-count').innerText = coins;

  document.getElementById('sell-form').reset();
  btn.innerText = "🚀 Post Book Live";
  btn.disabled = false;

  alert("🎉 Book listed! Tap it anytime to view details or mark as sold.");
  showTab('buy');
  renderBooks();
});

// Render Home Screen Cards
function renderBooks() {
  const dealsCarousel = document.getElementById('deals-carousel');
  const bookList = document.getElementById('book-list');
  const searchQuery = document.getElementById('search-input').value.toLowerCase();

  document.getElementById('total-badge').innerText = books.length;
  dealsCarousel.innerHTML = '';
  bookList.innerHTML = '';

  books.forEach((book, index) => {
    const off = book.mrp > book.price ? Math.round(((book.mrp - book.price) / book.mrp) * 100) : 50;
    const cover = (book.photos && book.photos.length > 0) ? book.photos[0] : "";

    const dealItem = document.createElement('div');
    dealItem.className = 'deal-card';
    dealItem.onclick = () => openDetail(index);
    dealItem.innerHTML = `
      <span class="blue-drop-badge">↓${off}%</span>
      <img src="${cover}" alt="${book.title}">
      <div class="deal-card-body">
        <div class="deal-title">${book.title}</div>
        <div class="deal-price">₹${book.price}</div>
      </div>
    `;
    dealsCarousel.appendChild(dealItem);
  });

  const filtered = books.map((b, i) => ({ ...b, originalIndex: i })).filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchQuery) || book.category.toLowerCase().includes(searchQuery);
    if (currentCategory === 'Under99') return matchesSearch && book.price <= 99;
    const matchesCat = currentCategory === 'All' || book.category === currentCategory;
    return matchesSearch && matchesCat;
  });

  if (filtered.length === 0) {
    bookList.innerHTML = '<p style="grid-column:span 2; text-align:center; padding:20px; color:#666;">No books found.</p>';
    return;
  }

  filtered.forEach(book => {
    const off = book.mrp > book.price ? Math.round(((book.mrp - book.price) / book.mrp) * 100) : 0;
    const cover = (book.photos && book.photos.length > 0) ? book.photos[0] : "";

    const card = document.createElement('div');
    card.className = 'sugg-card';
    card.onclick = () => openDetail(book.originalIndex);
    card.innerHTML = `
      ${off > 0 ? `<span class="blue-drop-badge">↓${off}%</span>` : ''}
      <img src="${cover}" alt="${book.title}">
      <div class="sugg-info">
        <div class="sugg-title">${book.title}</div>
        <div class="sugg-prices">
          <span class="sugg-sell">₹${book.price}</span>
          ${book.mrp ? `<span class="sugg-mrp">₹${book.mrp}</span>` : ''}
        </div>
        <div class="sugg-seller">${book.condition || 'Used'} • ${book.seller}</div>
        <div class="sugg-actions">
          <button class="bargain-pill">View & Bargain 💬</button>
        </div>
      </div>
    `;
    bookList.appendChild(card);
  });
}

// Open Full Product Detail Modal
function openDetail(index) {
  selectedBookIndex = index;
  const book = books[index];
  const off = book.mrp > book.price ? Math.round(((book.mrp - book.price) / book.mrp) * 100) : 0;
  const saved = book.mrp > book.price ? (book.mrp - book.price) : 0;

  document.getElementById('detail-discount').innerText = off > 0 ? `↓${off}% OFF` : 'GREAT DEAL';
  document.getElementById('detail-cat').innerText = book.category;
  document.getElementById('detail-cond').innerText = book.condition || 'Good Condition';
  document.getElementById('detail-title').innerText = book.title;
  document.getElementById('detail-price').innerText = `₹${book.price}`;
  document.getElementById('detail-mrp').innerText = book.mrp ? `₹${book.mrp}` : '';
  document.getElementById('detail-save').innerText = saved > 0 ? `You save ₹${saved}!` : '';
function startVoiceSearch() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Voice search requires opening this page in Chrome.");
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.onresult = (e) => {
    document.getElementById('searchInput').value = e.results[0][0].transcript;
    renderBooks();
  };
  recognition.start();