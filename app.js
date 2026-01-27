// --- CONFIGURATION ---
// PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "AIzaSyB6bqLfye5e2GSbfieS1bbhnJj1lIOWzmQ",
  authDomain: "ecomarket-bca.firebaseapp.com",
  projectId: "ecomarket-bca",
  storageBucket: "ecomarket-bca.firebasestorage.app",
  messagingSenderId: "268163649537",
  appId: "1:268163649537:web:e5f29146e132d7cb033000"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

// --- STATE MANAGEMENT ---
let user = null;

// Listen for Login State Changes
auth.onAuthStateChanged((currentUser) => {
    user = currentUser;
    updateNav();
    // Default to home only on first load
    if(!window.location.hash) router('home');
});

function updateNav() {
    const btn = document.getElementById('authBtn');
    if (user) {
        btn.innerText = "Logout";
        btn.onclick = () => auth.signOut();
    } else {
        btn.innerText = "Login with Google";
        btn.onclick = handleAuth;
    }
}

async function handleAuth() {
    try {
        await auth.signInWithPopup(provider);
    } catch (error) {
        console.error("Login failed", error);
        alert("Login failed: " + error.message);
    }
}

// --- ROUTER (The Engine) ---
function router(view) {
    const app = document.getElementById('app');
    
    if (view === 'home') {
        renderHome(app);
    } else if (view === 'sell') {
        if (!user) {
            alert("Please login to sell items!");
            handleAuth();
            return;
        }
        renderSell(app);
    }
}

// --- VIEW: HOME (Browse) ---
async function renderHome(container) {
    container.innerHTML = '<h2>♻️ Latest Recyclable Finds</h2><div class="grid" id="grid">Loading...</div>';
    
    const grid = document.getElementById('grid');
    const snapshot = await db.collection('items').orderBy('createdAt', 'desc').get();
    
    if (snapshot.empty) {
        grid.innerHTML = "<p>No items yet. Be the first to sell!</p>";
        return;
    }

    let html = '';
    snapshot.forEach(doc => {
        const item = doc.data();
        html += `
            <div class="card">
                <img src="${item.image || 'https://via.placeholder.com/250?text=No+Image'}" alt="${item.title}">
                <div class="card-content">
                    <h3>${item.title}</h3>
                    <p class="price">₹${item.price}</p>
                    <p>${item.description}</p>
                    <div class="seller">
                        Listed by: ${item.sellerName}<br>
                        Email: ${item.sellerEmail}
                    </div>
                </div>
            </div>
        `;
    });
    grid.innerHTML = html;
}

// --- VIEW: SELL (Form) ---
function renderSell(container) {
    container.innerHTML = `
        <div class="form-container">
            <h2>Sell an Item</h2>
            <form id="sellForm">
                <label>Item Name</label>
                <input type="text" id="title" required placeholder="Ex: Old Textbooks">
                
                <label>Price (₹)</label>
                <input type="number" id="price" required placeholder="500">
                
                <label>Image URL</label>
                <input type="url" id="imgUrl" placeholder="Paste an image link (e.g., from Imgur)">
                <small>Tip: For a demo, search an image on Google, right click -> Copy Image Address</small>
                <br><br>

                <label>Description</label>
                <textarea id="desc" required placeholder="Condition, details..."></textarea>
                
                <button type="submit">List Item</button>
            </form>
        </div>
    `;

    document.getElementById('sellForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('title').value;
        const price = document.getElementById('price').value;
        const img = document.getElementById('imgUrl').value;
        const desc = document.getElementById('desc').value;

        try {
            await db.collection('items').add({
                title: title,
                price: price,
                image: img,
                description: desc,
                sellerId: user.uid,
                sellerName: user.displayName,
                sellerEmail: user.email,
                createdAt: new Date()
            });
            alert("Item listed successfully!");
            router('home');
        } catch (error) {
            console.error("Error adding doc: ", error);
            alert("Error listing item.");
        }
    });
}