/* TrueFew — Vanilla JS MVP (Demo mode)
   - Landing -> Create Profile / Sign In / View Demo
   - Demo dashboard with seeded user, feed CRUD, media embed, interests news
   - Firebase Auth/Firestore integration included
*/

// Debug mode - logs to console
const DEBUG = true;
function log(...args) {
  if (DEBUG) console.log('[TrueFew]', ...args);
}

// Initialize app when DOM is ready
function initializeApp() {
  log('App initializing...');
  log('Firebase available:', typeof firebase !== 'undefined');
  log('NewsFeed available:', typeof NewsFeed !== 'undefined');
  log('Bootstrap available:', typeof bootstrap !== 'undefined');
  log('Cropper available:', typeof Cropper !== 'undefined');

  // Wire profile search
  setupProfileSearch();

  // Wire demo buttons
  setupDemoButtons();

  // Wire sign out button
  setupAuthButtons();

  // Initial composer alignment
  setTimeout(() => updateComposerLayout(), 40);

  // Restore user session if signed in
  if (window.auth && typeof auth.onAuthStateChanged === 'function') {
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        // Fetch user profile from Firestore
        const profileDoc = await db.collection('users').doc(user.uid).get();
        if (profileDoc.exists) {
          state.currentUser = profileDoc.data();
          hydrateProfile();
          buildInterests();
          buildSuggestions();
          if (window.updateAuthButtons) window.updateAuthButtons();

          // Listen for real-time friend request count updates
          db.collection('users').doc(user.uid).onSnapshot((doc) => {
            if (doc.exists) {
              const data = doc.data();
              state.currentUser.friendRequests = data.friendRequests || 0;
              state.currentUser.messages = data.messages || 0;

              // Update badges if dashboard is visible
              const friendReqBadge = document.getElementById('friendReqCount');
              const msgBadge = document.getElementById('msgCount');
              if (friendReqBadge) {
                friendReqBadge.textContent = state.currentUser.friendRequests;
                friendReqBadge.className = state.currentUser.friendRequests > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
              }
              if (msgBadge) {
                msgBadge.textContent = state.currentUser.messages;
                msgBadge.className = state.currentUser.messages > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
              }
            }
          });
        }
      }
      // Always handle the current path after auth state is determined
      handlePathRoute();
    });
  } else {
    handlePathRoute();
  }
// Toggle navbar buttons based on auth state
function setupAuthButtons() {
  const signInBtn = byId('navSignIn');
  const signOutBtn = byId('navSignOut');
  const viewDemoBtn = byId('navViewDemo');
  const createProfileBtn = byId('navCreateProfile');
  const userAvatarItem = byId('navUserAvatarItem');
  const userAvatarImg = byId('navUserAvatarImg');
  const userAvatarLink = byId('navUserAvatar');
  const userNameSpan = byId('navUserName');

  function updateButtons() {
    if (state.currentUser) {
      // Hide sign in, view demo, and create profile buttons
      signInBtn.classList.add('d-none');
      viewDemoBtn.classList.add('d-none');
      createProfileBtn.classList.add('d-none');

      // Show sign out and user avatar
      signOutBtn.classList.remove('d-none');
      userAvatarItem.classList.remove('d-none');

      // Set user avatar image and name
      userAvatarImg.src = state.currentUser.avatar;
      userNameSpan.textContent = `${state.currentUser.firstName} ${state.currentUser.lastName}`;
    } else {
      // Show sign in, view demo, and create profile buttons
      signInBtn.classList.remove('d-none');
      viewDemoBtn.classList.remove('d-none');
      createProfileBtn.classList.remove('d-none');

      // Hide sign out and user avatar
      signOutBtn.classList.add('d-none');
      userAvatarItem.classList.add('d-none');
    }
  }
  updateButtons();

  // Listen for avatar click - go to dashboard
  userAvatarLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.currentUser) {
      const username = (state.currentUser.firstName + state.currentUser.lastName).replace(/\s+/g, '');
      window.history.pushState({}, '', `/${username}/Dashboard`);
      handlePathRoute();
      collapseNavbar();
    }
  });

  // Listen for sign out
  signOutBtn.addEventListener('click', async () => {
    log('Sign out clicked, current user:', state.currentUser?.firstName);

    // If using Firebase auth, sign out properly
    if (window.auth && window.FirebaseAuth && state.currentUser && state.currentUser.uid !== 'demo-1') {
      log('Signing out from Firebase...');
      await FirebaseAuth.signOut();
    }

    // Clear local state FIRST
    state.currentUser = null;
    state.posts = [];
    state.news = [];
    log('State cleared, currentUser is now:', state.currentUser);

    // Update UI
    document.body.classList.remove('tf-bg', 'demo-mode');
    document.body.classList.add('landing-mode');
    landing.classList.remove('d-none');
    dashboard.classList.add('d-none');
    profileView.classList.add('d-none');
    updateButtons();
    renderFeed();
    renderNews();

    // Navigate to landing page - use replaceState to avoid back button issues
    window.history.replaceState({}, '', '/Home');
    log('Navigating to /Home, calling handlePathRoute...');
    handlePathRoute();
  });
  // Expose for other updates
  window.updateAuthButtons = updateButtons;
}
}

// Toggle password visibility
window.togglePassword = function(inputId, button) {
  const input = document.getElementById(inputId);
  const icon = button.querySelector('i');

  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('bi-eye');
    icon.classList.add('bi-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('bi-eye-slash');
    icon.classList.add('bi-eye');
  }
};

document.addEventListener('DOMContentLoaded', initializeApp);
// Listen for browser navigation (back/forward)
window.addEventListener('popstate', handlePathRoute);

// Simplified composer layout - no manual positioning needed with sticky
function updateComposerLayout() {
  // With sticky positioning, we don't need to manually position the composer
  // Just let CSS handle it naturally within its column
}

window.addEventListener('resize', updateComposerLayout);

// -------- Seed Data --------
const ALL_INTERESTS = [
  "Art","Animation","Architecture","Astronomy","Backpacking","Baking","Basketball","Books","Camping","Cars",
  "Chess","Climbing","Coffee","Cooking","Cycling","Design","DIY","Drawing","Entrepreneurship","Fashion",
  "Film","Fitness","Gardening","Gaming","Guitar","Hiking","History","Home Studio","Investing","Jazz",
  "Journalism","Mindfulness","Minimalism","Music Production","Nutrition","Photography","Piano","Podcasts","Poetry","Programming",
  "Puzzles","Robotics","Running","Sci‑Fi","Skateboarding","Sneakers","Soccer","Street Art","Swimming","Theatre"
]; // 50 items

const demoUser = {
  uid: "demo-1",
  firstName: "Alex",
  lastName: "River",
  email: "alex@example.com",
  dob: "1996-08-24",
  city: "Atlanta",
  state: "GA",
  country: "USA",
  avatar: "https://i.pravatar.cc/150?img=15",
  interests: ["Design","Music Production","Photography","Running","Coffee","Books","Film","Fitness"],
  friendRequests: 3,
  messages: 5
};

let state = {
  currentUser: null,
  posts: [],
  news: [],
  activeInterest: "All"
};

// Utility
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];
const byId = id => document.getElementById(id);

function timeAgo(ts){
  const diff = Math.floor((Date.now() - ts)/1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff/60) + 'm ago';
  if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
  const days = Math.floor(diff / 86400);
  if (days < 7) return days + 'd ago';
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return weeks + 'w ago';
  const months = Math.floor(days / 30);
  if (months < 12) return months + 'mo ago';
  const years = Math.floor(days / 365);
  return years + 'y ago';
}

// -------- View switching --------
const landing = byId("landing");
const dashboard = byId("dashboard");
const profileView = byId("profileView");

// Handle navbar home/logo click
const navHome = byId("navHome");
if (navHome) {
  navHome.addEventListener("click", (e) => {
    e.preventDefault();
    window.history.pushState({}, '', '/Home');
    handlePathRoute();
    window.scrollTo({top:0, behavior:"smooth"});
  });
}

$$("a.nav-link[data-view]").forEach(a=>{
  a.addEventListener("click", (e)=>{
    e.preventDefault();
    const view = a.getAttribute("data-view");
    if(view==="landing"){
      window.history.pushState({}, '', '/Home');
      handlePathRoute();
    }
    else if(state.currentUser) {
      const username = (state.currentUser.firstName + state.currentUser.lastName).replace(/\s+/g, '');
      window.history.pushState({}, '', `/${username}/Dashboard`);
      handlePathRoute();
    }
    window.scrollTo({top:0, behavior:"smooth"});
  });
});

// Setup profile search in navbar
function setupProfileSearch() {
  const searchInput = byId('profileSearchInput');
  if (!searchInput) return;

  // Create dropdown container
  const dd = document.createElement('div');
  dd.className = 'list-group position-absolute';
  dd.style.zIndex = 1200;
  dd.style.display = 'none';
  dd.style.minWidth = '260px';
  document.body.appendChild(dd);

  let searchTimer = null;
  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    clearTimeout(searchTimer);
    if (!q) {
      dd.style.display = 'none';
      return;
    }
    // Show loading state
    dd.innerHTML = '<div class="list-group-item">Searching...</div>';
    dd.style.display = 'block';
    const rect = searchInput.getBoundingClientRect();
    dd.style.top = (rect.bottom + window.scrollY) + 'px';
    dd.style.left = rect.left + 'px';

    searchTimer = setTimeout(async () => {
      await doProfileSearch(q, dd, searchInput);
    }, 350);
  });

  // Hide on blur
  searchInput.addEventListener('blur', () => setTimeout(() => dd.style.display = 'none', 200));
}

// Search profiles (searches both Firebase users and demo profiles)
async function doProfileSearch(query, dropdown, input) {
  const q = query.toLowerCase();
  let matches = [];

  // Always include demo profiles
  const mockProfiles = [
    {firstName: "Alex", lastName: "River", avatar: "https://i.pravatar.cc/150?img=15", city: "Atlanta", state: "GA", interests: ["Design","Music Production","Photography"], uid: "demo-1", dob: "1996-08-24"},
    {firstName: "Sam", lastName: "Wu", avatar: "https://i.pravatar.cc/150?img=12", city: "Seattle", state: "WA", interests: ["Photography","Running"], uid: "samwu", dob: "1995-03-15"},
    {firstName: "Jamie", lastName: "Lee", avatar: "https://i.pravatar.cc/150?img=32", city: "Portland", state: "OR", interests: ["Design","Books"], uid: "jamielee", dob: "1997-07-22"},
    {firstName: "Riley", lastName: "Chen", avatar: "https://i.pravatar.cc/150?img=21", city: "Austin", state: "TX", interests: ["Fitness","Music Production"], uid: "rileychen", dob: "1994-11-08"},
  ];

  // Search mock profiles
  const mockMatches = mockProfiles.filter(p =>
    p.firstName.toLowerCase().includes(q) ||
    p.lastName.toLowerCase().includes(q) ||
    p.interests.some(i => i.toLowerCase().includes(q))
  );
  matches.push(...mockMatches);

  // If Firebase is available, search real users too
  if (window.db) {
    try {
      // Search by first name (case-insensitive search requires some workarounds)
      const usersSnapshot = await db.collection('users').get();

      usersSnapshot.forEach(doc => {
        const user = doc.data();
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        const matchesName = user.firstName.toLowerCase().includes(q) ||
                           user.lastName.toLowerCase().includes(q) ||
                           fullName.includes(q);
        const matchesInterest = user.interests?.some(i => i.toLowerCase().includes(q));

        if (matchesName || matchesInterest) {
          // Don't include duplicates (check by uid)
          if (!matches.find(m => m.uid === user.uid)) {
            matches.push(user);
          }
        }
      });
    } catch (error) {
      console.error('Error searching Firebase users:', error);
      // Continue with just mock results
    }
  }

  dropdown.innerHTML = '';

  if (matches.length === 0) {
    dropdown.innerHTML = '<div class="list-group-item">No results found</div>';
    dropdown.style.display = 'block';
    return;
  }

  // Limit to 10 results for better UX
  matches.slice(0, 10).forEach(p => {
    const item = document.createElement('a');
    item.className = 'list-group-item list-group-item-action';
    item.href = '#';
    item.innerHTML = `
      <div class="d-flex align-items-center gap-2">
        <img src="${p.avatar}" class="rounded-circle" width="32" height="32">
        <div>
          <div class="fw-semibold">${p.firstName} ${p.lastName}</div>
          <div class="small text-muted">${p.city}, ${p.state}</div>
        </div>
      </div>
    `;
    item.addEventListener('click', (e) => {
      e.preventDefault();
      showProfileSummary(p);
      dropdown.style.display = 'none';
      input.value = '';
    });
    dropdown.appendChild(item);
  });

  // Position dropdown below input
  const rect = input.getBoundingClientRect();
  dropdown.style.top = (rect.bottom + window.scrollY) + 'px';
  dropdown.style.left = rect.left + 'px';
  dropdown.style.display = 'block';
}

// Show profile summary modal
function showProfileSummary(profile) {
  byId('psAvatar').src = profile.avatar;
  byId('psName').textContent = `${profile.firstName} ${profile.lastName}`;
  byId('psLocation').textContent = `${profile.city}, ${profile.state}`;
  byId('psInterests').textContent = profile.interests.join(', ');

  // Wire up the view profile button
  const viewBtn = byId('psViewProfileBtn');
  viewBtn.onclick = () => {
    bootstrap.Modal.getInstance(byId('profileSummaryModal')).hide();
    showProfileView(profile);
  };

  const modal = new bootstrap.Modal(byId('profileSummaryModal'));
  modal.show();
}

// Show full profile view
function showProfileView(profile) {
  // Store viewed profile for messaging
  state.viewedProfile = profile;

  // Update URL to reflect profile being viewed
  const username = (profile.firstName + profile.lastName).replace(/\s+/g, '');
  if (location.hash !== `#/${username}`) {
    location.hash = `#/${username}`;
  }

  // Update body styling for profile view - keep same background as current mode
  document.body.classList.remove('landing-mode');
  // Keep demo-mode or tf-bg class based on current user
  if (state.currentUser && state.currentUser.uid === 'demo-1') {
    document.body.classList.add('demo-mode');
    document.body.classList.remove('tf-bg');
  } else if (state.currentUser && state.currentUser.uid !== 'demo-1') {
    document.body.classList.add('tf-bg');
    document.body.classList.remove('demo-mode');
  } else {
    // Not signed in - use demo mode styling
    document.body.classList.add('demo-mode');
    document.body.classList.remove('tf-bg');
  }

  // Hide other views
  landing.classList.add('d-none');
  dashboard.classList.add('d-none');
  profileView.classList.remove('d-none');

  // Populate profile information
  byId('pvAvatar').src = profile.avatar;
  byId('pvName').textContent = `${profile.firstName} ${profile.lastName}`;
  byId('pvLocation').textContent = `${profile.city}, ${profile.state}`;

  // Calculate age from DOB if available
  if (profile.dob) {
    const birthDate = new Date(profile.dob);
    const age = Math.floor((Date.now() - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
    byId('pvDOB').textContent = `${age} years old`;
  } else {
    byId('pvDOB').textContent = '';
  }

  // Show/hide action buttons (only show if viewing someone else's profile and user is signed in)
  const sendMsgBtn = byId('pvSendMessageBtn');
  const addFriendBtn = byId('pvAddFriendBtn');

  if (state.currentUser && profile.uid !== state.currentUser.uid) {
    sendMsgBtn.classList.remove('d-none');
    addFriendBtn.classList.remove('d-none');
  } else {
    sendMsgBtn.classList.add('d-none');
    addFriendBtn.classList.add('d-none');
  }

  // Display interests as badges
  const interestsContainer = byId('pvInterests');
  interestsContainer.innerHTML = '';
  (profile.interests || []).forEach(interest => {
    const badge = document.createElement('span');
    badge.className = 'badge bg-primary';
    badge.textContent = interest;
    interestsContainer.appendChild(badge);
  });

  // Handle posts visibility based on sign-in status
  const postsSection = byId('pvPostsSection');
  const signInPrompt = byId('pvSignInPrompt');

  if (!state.currentUser) {
    // Not signed in - show sign-in prompt
    postsSection.classList.add('d-none');
    signInPrompt.classList.remove('d-none');
  } else {
    // Signed in - show posts
    signInPrompt.classList.add('d-none');
    postsSection.classList.remove('d-none');

    // Filter and display user's posts
    const userPosts = state.posts.filter(p => p.uid === profile.uid);
    const postsContainer = byId('pvPosts');
    postsContainer.innerHTML = '';

    if (userPosts.length === 0) {
      postsContainer.innerHTML = '<p class="text-muted text-center">No posts yet</p>';
    } else {
      userPosts.sort((a, b) => b.ts - a.ts).forEach(post => {
        const postCard = createPostCard(post);
        postsContainer.appendChild(postCard);
      });
    }
  }

  window.scrollTo({top: 0, behavior: 'smooth'});
}

// Create a post card element (extracted from renderFeed for reuse)
function createPostCard(post) {
  const node = postTpl.content.cloneNode(true);
  const card = node.querySelector('.card');
  if (card) card.dataset.id = post.id;

  const avatar = node.querySelector('img.rounded-circle');
  const name = node.querySelector('.user-name');
  const time = node.querySelector('.time-ago');
  if (avatar) avatar.src = post.avatar;
  if (name) name.textContent = post.userName;
  if (time) time.textContent = timeAgo(post.ts);

  const text = node.querySelector('.post-text');
  if (text) text.textContent = post.text;

  const mediaBox = node.querySelector('.post-media');
  if (mediaBox && Array.isArray(post.media)) {
    let mediaHTML = "";
    // Display images in a grid if more than one
    const images = post.media.filter(m => m.type === "image");
    if (images.length) {
      mediaHTML += `<div class=\"row g-2\">`;
      images.forEach((img, idx) => {
        mediaHTML += `<div class=\"col-6 position-relative\"><img src=\"${img.src}\" alt=\"photo\" style=\"width:100%;border-radius:8px;\">`;
        // Only allow editing for own posts
        if (state.currentUser && post.uid === state.currentUser.uid) {
          mediaHTML += `<button class=\"btn btn-sm btn-outline-secondary position-absolute\" style=\"top:6px;right:6px;z-index:2;\" data-edit-image=\"${idx}\" title=\"Edit Image\"><i class=\"bi bi-pencil\"></i></button>`;
        }
        mediaHTML += `</div>`;
      });
      mediaHTML += `</div>`;
    }
    // Display video/music below images
    post.media.filter(m => m.type !== "image").forEach(m => {
      mediaHTML += renderMediaHTML(m);
    });
    // If this post has a shared post attachment, render it
    if (post.sharedPost) {
      const sp = post.sharedPost;
      mediaHTML += `
        <div class=\"shared-post-attachment mt-2 p-3 border rounded\">\n          <div class=\"d-flex align-items-center gap-2 mb-2\">\n            <img src=\"${sp.avatar}\" class=\"rounded-circle\" width=\"24\" height=\"24\">\n            <div class=\"small\">\n              <div class=\"fw-semibold\">${sp.userName}</div>\n              <div class=\"text-muted\">${timeAgo(sp.ts)}</div>\n            </div>\n          </div>\n          <div class=\"small\">${sp.text}</div>\n          ${sp.media ? '<div class=\"mt-2\">' + renderMediaHTML(sp.media) + '</div>' : ''}\n        </div>\n      `;
    }
    mediaBox.innerHTML = mediaHTML;
    // Add event listeners for edit buttons
    images.forEach((img, idx) => {
      const editBtn = mediaBox.querySelector(`[data-edit-image=\"${idx}\"]`);
      if (editBtn) {
        editBtn.addEventListener("click", (e) => {
          e.preventDefault();
          // Open crop modal for this image
          cropImg.src = img.src;
          editingImageIndex = idx;
          editingPostId = post.id;
          // Find the post in state.posts and set as pendingMedia for editing
          const postIndex = state.posts.findIndex(p => p.id === post.id);
          if (postIndex !== -1) {
            pendingMedia = state.posts[postIndex].media.filter(m => m.type === "image");
          }
          setTimeout(() => {
            cropper?.destroy();
            cropper = new Cropper(cropImg, { viewMode: 1, dragMode: 'move', autoCropArea: 1, responsive: true });
            rotate = 0;
            cropModal.show();
          }, 20);
        });
      }
    });
  } else if (mediaBox && post.media) {
    // Fallback for single media object
    mediaBox.innerHTML = renderMediaHTML(post.media);
  }

  const likeCountEl = node.querySelector('.like-count');
  const commentCountEl = node.querySelector('.comment-count');
  if (likeCountEl) likeCountEl.textContent = String(post.likes ?? 0);
  if (commentCountEl) commentCountEl.textContent = String(post.comments?.length ?? 0);

  // Controls visibility of Edit/Delete (only for own posts)
  const editItem = node.querySelector('.edit-post');
  const delItem = node.querySelector('.delete-post');
  if (!state.currentUser || post.uid !== state.currentUser.uid) {
    if (editItem) editItem.classList.add('d-none');
    if (delItem) delItem.classList.add('d-none');
  }

  // Actions
  const likeBtn = node.querySelector('.like-btn');
  if (likeBtn) likeBtn.addEventListener('click', () => { post.likes = (post.likes||0)+1; renderFeed(); });

  const commentBtn = node.querySelector('.comment-btn');
  if (commentBtn && card) commentBtn.addEventListener('click', () => {
    const cb = card.querySelector('.comment-box'); if (cb) cb.classList.toggle('d-none');
  });

  const addCommentBtn = node.querySelector('.add-comment');
  if (addCommentBtn && card && state.currentUser) addCommentBtn.addEventListener('click', () => {
    const input = card.querySelector('.comment-input');
    const val = input?.value.trim();
    if (!val) return;
    post.comments = post.comments || [];
    post.comments.push({ user: state.currentUser.firstName, text: val });
    if (input) input.value = '';
    renderFeed();
  });

  const shareBtn = node.querySelector('.share-btn');
  if (shareBtn && state.currentUser) shareBtn.addEventListener('click', () => sharePost(post));

  if (editItem && state.currentUser && post.uid === state.currentUser.uid) {
    editItem.addEventListener('click', () => editPost(card, post));
  }
  if (delItem && state.currentUser && post.uid === state.currentUser.uid) {
    delItem.addEventListener('click', () => deletePost(post.id));
  }

  // Comments list
  const commentsEl = node.querySelector('.comments');
  if (commentsEl) {
    (post.comments || []).forEach(c => {
      const p = document.createElement('div');
      p.innerHTML = '<span class="fw-semibold">' + c.user + ':</span> ' + c.text;
      commentsEl.appendChild(p);
    });
  }

  return node;
}

// Wire hero and nav demo triggers to load demo
function setupDemoButtons() {
  const heroDemo = byId('heroViewDemo');
  const navDemo = byId('navViewDemo');

  if (heroDemo) {
    heroDemo.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({}, '', '/DemoProfile');
      handlePathRoute();
      collapseNavbar();
    });
  }

  if (navDemo) {
    navDemo.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({}, '', '/DemoProfile');
      handlePathRoute();
      collapseNavbar();
    });
  }
}

function collapseNavbar(){
  const nav = document.getElementById('nav');
  if (!nav) return;
  try {
    const bsCollapse = bootstrap.Collapse.getInstance(nav) || new bootstrap.Collapse(nav, {toggle:false});
    bsCollapse.hide();
  } catch (e) { /* ignore */ }
}

function loadDemo(){
  log('Loading demo mode...');
  state.currentUser = demoUser;

  // Update URL if not already set
  if (location.hash !== '#/DemoProfile' && !location.hash.includes('AlexRiver/Dashboard')) {
    location.hash = '#/AlexRiver/Dashboard';
  }

  // Ensure body gets demo-mode class so demo-specific styles (background image, white cards) apply
  try { document.body.classList.add('demo-mode'); document.body.classList.remove('landing-mode'); } catch(e) { /* noop */ }
  landing.classList.add("d-none");
  dashboard.classList.remove("d-none");
  profileView.classList.add("d-none"); // Hide profile view when loading demo
  hydrateProfile();
  seedDemoPosts();
  renderFeed();
  buildInterests();
  loadNewsDemo(); // Load news feed
  buildSuggestions();
  // Update composer layout after demo UI is visible
  setTimeout(() => updateComposerLayout(), 80);
  log('Demo loaded successfully');
}

// Clean URL routing system
function handlePathRoute(){
  const path = decodeURIComponent(window.location.pathname.replace(/^\//, ''));
  log('handlePathRoute called with path:', path, 'currentUser:', state.currentUser?.firstName || 'null');

  // Route patterns
  if (path === 'Home' || path === '') {
    // Landing page - always accessible
    log('Showing landing page');
    showLanding();
  } else if (path === 'DemoProfile') {
    // Demo mode - always accessible
    log('Loading demo mode');
    loadDemo();
  } else if (path.endsWith('/Dashboard')) {
    // User dashboard - requires authentication
    if (!state.currentUser) {
      // Not authenticated - redirect to landing
      log('Not authenticated, redirecting to landing');
      window.history.replaceState({}, '', '/Home');
      showLanding();
      return;
    }
    log('Showing dashboard for authenticated user');
    const username = path.replace('/Dashboard', '');
    showDashboard(username);
  } else {
    // Profile view - treat path as username
    log('Showing profile view for:', path);
    showProfileForUsername(path);
  }
}

function showLanding() {
  document.body.classList.remove('demo-mode', 'tf-bg');
  document.body.classList.add('landing-mode');
  landing.classList.remove('d-none');
  dashboard.classList.add('d-none');
  profileView.classList.add('d-none');
}

function showDashboard(username) {
  log('showDashboard called for:', username);

  // Verify current user matches username
  if (state.currentUser) {
    const currentUsername = (state.currentUser.firstName + state.currentUser.lastName).replace(/\s+/g, '');
    if (username !== currentUsername && username !== 'AlexRiver') {
      // Redirect to correct username
      location.hash = `#/${currentUsername}/Dashboard`;
      return;
    }
  }

  // Show dashboard with appropriate styling
  if (username === 'AlexRiver') {
    // Demo mode - use demo styling
    document.body.classList.add('demo-mode');
    document.body.classList.remove('landing-mode', 'tf-bg');

    // If this is demo mode and posts aren't loaded, seed them
    if (state.posts.length === 0) {
      seedDemoPosts();
    }
  } else {
    // Authenticated user - use dark background
    document.body.classList.add('tf-bg');
    document.body.classList.remove('landing-mode', 'demo-mode');

    // For authenticated users, ensure feed subscription is active
    if (window.FirebaseData && state.currentUser && state.currentUser.uid !== 'demo-1') {
      log('Re-subscribing to feed for authenticated user');
      // Don't re-subscribe if already subscribed, just render what we have
      if (state.posts.length === 0) {
        FirebaseData.subscribeToFeed((posts) => {
          state.posts = posts;
          renderFeed();
        });
      }
    }
  }

  landing.classList.add('d-none');
  dashboard.classList.remove('d-none');
  profileView.classList.add('d-none');

  // Always render feed and news when showing dashboard
  log('Rendering feed, posts count:', state.posts.length);
  renderFeed();
  loadNewsDemo();

  window.scrollTo({top: 0, behavior: 'smooth'});
}

function showProfileForUsername(username) {
  // Find profile by username
  let profile = null;

  // Check if it's the demo user
  if (username.toLowerCase() === 'alexriver' || username === 'demo') {
    profile = demoUser;
  } else if (state.currentUser) {
    const currentUsername = (state.currentUser.firstName + state.currentUser.lastName).replace(/\s+/g, '');
    if (username === currentUsername) {
      profile = state.currentUser;
    }
  }

  // For demo: show suggested friends as potential profiles
  if (!profile) {
    const mockProfiles = [
      {firstName: "Sam", lastName: "Wu", avatar: "https://i.pravatar.cc/150?img=12", city: "Seattle", state: "WA", interests: ["Photography","Running"], uid: "samwu", dob: "1995-03-15"},
      {firstName: "Jamie", lastName: "Lee", avatar: "https://i.pravatar.cc/150?img=32", city: "Portland", state: "OR", interests: ["Design","Books"], uid: "jamielee", dob: "1997-07-22"},
      {firstName: "Riley", lastName: "Chen", avatar: "https://i.pravatar.cc/150?img=21", city: "Austin", state: "TX", interests: ["Fitness","Music Production"], uid: "rileychen", dob: "1994-11-08"},
    ];

    profile = mockProfiles.find(p =>
      (p.firstName + p.lastName).toLowerCase().replace(/\s+/g, '') === username.toLowerCase()
    );
  }

  if (profile) {
    showProfileView(profile);
  } else {
    // Profile not found - redirect to home
    window.history.pushState({}, '', '/Home');
    handlePathRoute();
  }
}

// Removed hashchange listener; SPA now uses pathname-based routing only

// -------- Profile UI --------
function hydrateProfile(){
  if(!state.currentUser) return;
  byId("profileAvatar").src = state.currentUser.avatar;
  byId("profileName").textContent = state.currentUser.firstName + " " + state.currentUser.lastName;
  byId("profileMeta").textContent = `${state.currentUser.city}, ${state.currentUser.state} • ${state.currentUser.country}`;

  // Update Friend Requests badge using count from friendRequests collection
  const friendReqBadge = byId("friendReqCount");
  if (state.currentUser && state.currentUser.uid) {
    db.collection('friendRequests')
      .where('to', '==', state.currentUser.uid)
      .where('status', '==', 'pending')
      .get()
      .then(snapshot => {
        const count = snapshot.size;
        friendReqBadge.textContent = count;
        friendReqBadge.className = count > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
      });
  } else {
    friendReqBadge.textContent = 0;
    friendReqBadge.className = 'badge text-bg-secondary';
  }

  // Update Messages badge with real unread count
  updateUnreadMessageCount();
}

// Updates the unread messages badge in the profile header
function updateUnreadMessageCount() {
  if (!state.currentUser) return;
  const unreadCount = state.currentUser.unreadMessages ?? 0;
  const msgBadge = byId("unreadMsgCount");
  if (msgBadge) {
    msgBadge.textContent = unreadCount;
    msgBadge.className = unreadCount > 0 ? 'badge text-bg-danger' : 'badge text-bg-secondary';
  }
}

// Suggested friends (overlap interests)
function buildSuggestions(){
  const pool = [
    {name:"Sam Wu", avatar:"https://i.pravatar.cc/150?img=12", interests:["Photography","Running","Coffee"]},
    {name:"Jamie Lee", avatar:"https://i.pravatar.cc/150?img=32", interests:["Design","Books","Film"]},
    {name:"Riley Chen", avatar:"https://i.pravatar.cc/150?img=21", interests:["Fitness","Music Production","Running"]},
    {name:"Taylor Fox", avatar:"https://i.pravatar.cc/150?img=47", interests:["Coffee","Photography","DIY"]},
  ];
  renderSuggestedFriends(pool);
}

function renderSuggestedFriends(pool){
  const ul = byId("suggestedFriends");
  ul.innerHTML = "";
  const mine = new Set(state.currentUser?.interests || []);
  pool.sort((a,b)=>{
    const overlap = arr => arr.filter(x=>mine.has(x)).length;
    return overlap(b.interests) - overlap(a.interests);
  }).forEach(p=>{
    const li = document.createElement("li");
    li.className = "list-group-item d-flex align-items-center gap-2";
    const displayName = p.firstName ? p.firstName + ' ' + p.lastName : p.name;
    const interestStr = p.interests.slice(0,2).join(", ");
    li.innerHTML = `
      <img src="${p.avatar}" class="rounded-circle suggested-friend-avatar" width="32" height="32">
      <div class="flex-grow-1 suggested-friend-info">
        <div class="small fw-semibold">${displayName}</div>
        <div class="small text-muted">${interestStr}...</div>
      </div>
      <button class="btn btn-sm btn-outline-primary add-friend-btn" title="Add Friend">+</button>
    `;

    // Make avatar and name clickable to view profile
    const avatar = li.querySelector('.suggested-friend-avatar');
    const info = li.querySelector('.suggested-friend-info');
    [avatar, info].forEach(el => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => {
        // Create a profile object from the friend data
        const profile = {
          firstName: p.firstName || p.name.split(' ')[0],
          lastName: p.lastName || p.name.split(' ')[1] || '',
          avatar: p.avatar,
          city: p.city || 'Unknown',
          state: p.state || '',
          interests: p.interests,
          uid: p.uid || 'friend-' + Math.random().toString(36).substr(2, 9),
          dob: p.dob
        };
        showProfileView(profile);
      });
    });

    const btn = li.querySelector('.add-friend-btn');
    btn.addEventListener('click', async (e)=>{
      e.stopPropagation(); // Prevent triggering profile view

      // Visual feedback
      btn.classList.remove('btn-outline-primary');
      btn.classList.add('btn-success');
      btn.textContent = '✓';
      btn.disabled = true;

      // If we have Firebase and this is a real user (not demo), save to Firebase
      if (window.db && state.currentUser && state.currentUser.uid !== 'demo-1' && p.uid && !p.uid.startsWith('friend-')) {
        try {
          // Create a friend request in Firestore with only allowed fields
          await db.collection('friendRequests').add({
            from: state.currentUser.uid,
            to: p.uid,
            status: 'pending',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });

          log('Friend request sent to:', p.firstName || p.name);
        } catch (error) {
          console.error('Error sending friend request:', error);
          alert('Failed to send friend request. Please try again.');
        }
      } else {
        // Demo mode - just update local state
        state.currentUser.friendRequests = (state.currentUser.friendRequests||0) + 1;
        const friendReqBadge = document.getElementById('friendReqCount');
        friendReqBadge.textContent = state.currentUser.friendRequests;
        // Update badge color to success (green) since there are now requests
        friendReqBadge.className = 'badge text-bg-success';
      }
    });
    ul.appendChild(li);
  });
}

// -------- Interests UI --------
function buildInterests(){
  const row = byId("interestPills");
  row.innerHTML = "";
  // helper: pick an icon class for an interest
  function getInterestIcon(name){
    const n = name.toLowerCase();
    if (n.includes('photo') || n.includes('camera')) return 'bi-camera';
    if (n.includes('music') || n.includes('piano') || n.includes('guitar')) return 'bi-music-note-beamed';
    if (n.includes('fitness') || n.includes('running') || n.includes('hiking')) return 'bi-heart-pulse';
    if (n.includes('coffee') || n.includes('baking') || n.includes('cooking')) return 'bi-cup-straw';
    if (n.includes('books') || n.includes('poetry') || n.includes('journalism')) return 'bi-book';
    if (n.includes('design') || n.includes('art') || n.includes('drawing')) return 'bi-palette';
    if (n.includes('film') || n.includes('cinema')) return 'bi-film';
    if (n.includes('programming') || n.includes('coding') || n.includes('robotics')) return 'bi-code-slash';
    if (n.includes('travel') || n.includes('backpacking') || n.includes('camping')) return 'bi-compass';
    if (n.includes('cars') || n.includes('sneakers') || n.includes('soccer') || n.includes('basketball')) return 'bi-star';
    return 'bi-dot';
  }

  const mk = (name)=>{
    const span = document.createElement("div");
    span.className = "tf-pill d-flex align-items-center";
    span.setAttribute('role','button');
    span.setAttribute('tabindex','0');
    // Special icon for "All"
    const icon = name === "All" ? 'bi-globe' : getInterestIcon(name);
    span.innerHTML = `<i class="bi ${icon} me-2"></i><span class="tf-pill-label">${name}</span>`;
    if(name === state.activeInterest) span.classList.add("active");
    span.addEventListener("click", ()=>{
      $$(".tf-pill", row).forEach(p=>p.classList.remove("active"));
      span.classList.add("active");
      state.activeInterest = name;
      renderNews();
    });
    // keyboard support (Enter / Space)
    span.addEventListener('keydown', (e)=>{
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); span.click(); }
    });
    return span;
  };

  row.appendChild(mk("All"));
  (state.currentUser?.interests || []).forEach(i=>row.appendChild(mk(i)));
}

// -------- News (Real-time feed with 100+ articles) --------
let newsRefreshInterval = null;

function loadNewsDemo(){
  const allInterests = state.currentUser?.interests || [];
  log('Loading news for interests:', allInterests);

  // Clear any existing refresh interval
  if (newsRefreshInterval) {
    clearInterval(newsRefreshInterval);
  }

  // Use Currents API for live news except in Demo mode
  if (window.NewsFeed && typeof NewsFeed.startAutoRefresh === 'function') {
    log('Starting NewsFeed auto-refresh...');
    // If in demo mode, use demo articles
    if (document.body.classList.contains('demo-mode')) {
      state.news = NewsFeed.generateDemoArticles(allInterests);
      renderNews();
    } else {
      newsRefreshInterval = NewsFeed.startAutoRefresh(allInterests, (articles) => {
        log('News articles loaded:', articles.length);
        state.news = articles;
        renderNews();
      });
    }
  } else {
    // Fallback: generate demo articles manually
    log('NewsFeed not available, generating demo articles...');
    state.news = NewsFeed.generateDemoArticles(allInterests);
    renderNews();
    log('Demo articles generated:', allInterests.length);
  }
}

function renderNews(){
  const list = byId("newsList");
  let items = state.news;
  if(state.activeInterest !== "All"){
    items = items.filter(a=>a.tag === state.activeInterest);
  }
  byId("newsCount").textContent = items.length.toString();
  list.innerHTML = "";

  if (items.length === 0) {
    list.innerHTML = '<div class="list-group-item text-center text-muted">No news available</div>';
    return;
  }

  items.forEach(a=>{
    const aEl = document.createElement("a");
    aEl.className = "list-group-item list-group-item-action";
    aEl.href = a.url;
    aEl.target = "_blank";
    aEl.rel = "noopener noreferrer";

    const timeStr = timeAgo(a.time);
    const titleShort = a.title.substring(0, 80) + (a.title.length > 80 ? '...' : '');

    aEl.innerHTML = `
      <div class="d-flex w-100 justify-content-between align-items-start">
        <h6 class="mb-1 small">${titleShort}</h6>
        <small class="text-muted text-nowrap ms-2">${timeStr}</small>
      </div>
      <small class="text-muted">${a.source} • ${a.tag}</small>
    `;
    list.appendChild(aEl);
  });
}

// TODO (Production):
// - Replace loadNewsDemo/renderNews with real RSS/NewsAPI fetching by interest keywords.
// - Use a serverless proxy to avoid CORS (Cloudflare Worker/Vercel Edge) and store articles in Firestore for "realtime" updates.
// - Keep at least 100 articles: paginate (infinite scroll) + periodic refresh.

// -------- Feed / Posts --------
const feedWrap = byId("feed");
const postTpl = byId("postTemplate");

function seedDemoPosts(){
  state.posts = [
    {
      id: crypto.randomUUID(),
      uid: demoUser.uid,
      userName: demoUser.firstName + " " + demoUser.lastName,
      avatar: demoUser.avatar,
      text: "First run at sunrise. New playlist = 🔥",
      media: { type:"image", src:"https://images.unsplash.com/photo-1549576490-b0b4831ef60a?auto=format&fit=crop&w=1200&q=60" },
      likes: 12,
      comments: [{user:"Sam",text:"Let's go!"},{user:"Jamie",text:"Share the playlist?"}],
      ts: Date.now() - 3600*1000
    },
    {
      id: crypto.randomUUID(),
      uid: "jamielee",
      userName: "Jamie Lee",
      avatar: "https://i.pravatar.cc/150?img=32",
      text: "Design notes on color systems and motion.",
      media: { type:"video", provider:"youtube", url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
      likes: 5,
      comments: [],
      ts: Date.now() - 7200*1000
    },
    {
      id: crypto.randomUUID(),
      uid: "samwu",
      userName: "Sam Wu",
      avatar: "https://i.pravatar.cc/150?img=12",
      text: "Morning coffee and photography tips. Captured this stunning landscape today!",
      media: { type:"image", src:"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=60" },
      likes: 18,
      comments: [{user:"Alex",text:"Amazing shot!"},{user:"Riley",text:"What camera did you use?"}],
      ts: Date.now() - 10800*1000
    },
    {
      id: crypto.randomUUID(),
      uid: "rileychen",
      userName: "Riley Chen",
      avatar: "https://i.pravatar.cc/150?img=21",
      text: "Just finished an intense workout session. Feeling pumped! 💪",
      media: { type:"image", src:"https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=60" },
      likes: 14,
      comments: [{user:"Sam",text:"Keep it up!"}],
      ts: Date.now() - 14400*1000
    },
    {
      id: crypto.randomUUID(),
      uid: demoUser.uid,
      userName: demoUser.firstName + " " + demoUser.lastName,
      avatar: demoUser.avatar,
      text: "Working on a new design project. Excited to share it soon!",
      likes: 8,
      comments: [],
      ts: Date.now() - 21600*1000
    }
  ];
}

function renderFeed(){
  feedWrap.innerHTML = "";
  if(!state.currentUser){ return; }

  state.posts
    .slice()
    .sort((a,b)=>b.ts - a.ts)
    .forEach(post => {
      const postCard = createPostCard(post);
      feedWrap.appendChild(postCard);
    });

  // After feed is rendered, update composer layout
  setTimeout(() => updateComposerLayout(), 20);
}

// Media render helper
function renderMediaHTML(media){
  if(!media) return "";
  if(media.type === "image"){
    return `<img src="${media.src}" alt="photo">`;
  }
  if(media.type === "video"){
    const {provider, url} = media;
    if(provider === "youtube"){
      const id = parseYouTubeId(url);
      if(!id) return "";
      return `<div class="ratio ratio-16x9"><iframe src="https://www.youtube.com/embed/${id}" allowfullscreen></iframe></div>`;
    }
    if(provider === "vimeo"){
      const id = parseVimeoId(url);
      if(!id) return "";
      return `<div class="ratio ratio-16x9"><iframe src="https://player.vimeo.com/video/${id}" allowfullscreen></iframe></div>`;
    }
  }
  if(media.type === "music"){
    const {provider, url} = media;
    if(provider === "spotify"){
      const embed = url.replace("/track/", "/embed/track/").replace("/album/", "/embed/album/").replace("/playlist/","/embed/playlist/");
      return `<iframe style="border-radius:12px" src="${embed}" height="152" frameBorder="0" allow="clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
    }
    if(provider === "apple"){
      // Apple Music embeddable iframe (works with public links)
      return `<iframe allow="autoplay *; encrypted-media *;" height="175" style="width:100%; overflow:hidden; background:transparent;" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-top-navigation-by-user-activation" src="https://embed.music.apple.com/us/album/">${url}</iframe>`;
    }
  }
  return "";
}

function parseYouTubeId(url){
  try{
    const u = new URL(url);
    if(u.hostname.includes("youtu.be")) return u.pathname.slice(1);
    if(u.searchParams.get("v")) return u.searchParams.get("v");
    if(u.pathname.includes("/shorts/")) return u.pathname.split("/shorts/")[1];
  }catch(e){}
  return null;
}
function parseVimeoId(url){
  try{
    const u = new URL(url);
    if(u.hostname.includes("vimeo.com")) return u.pathname.replace("/","");
  }catch(e){}
  return null;
}
function detectMusicProvider(url){
  if(/open\.spotify\.com/.test(url)) return "spotify";
  if(/music\.apple\.com/.test(url)) return "apple";
  return null;
}

// CRUD actions
function sharePost(post){
  // Create a new post with the original post as a shared attachment
  const sharedPost = {
    id: crypto.randomUUID(),
    uid: state.currentUser.uid,
    userName: state.currentUser.firstName + " " + state.currentUser.lastName,
    avatar: state.currentUser.avatar,
    text: "", // User can add their own comment
    sharedPost: { // Store the original post as an attachment
      userName: post.userName,
      avatar: post.avatar,
      text: post.text,
      media: post.media,
      ts: post.ts
    },
    likes: 0,
    comments: [],
    ts: Date.now()
  };
  state.posts.push(sharedPost);
  renderFeed();
}
function editPost(card, post){
  const textEl = card.querySelector(".post-text");
  const current = post.text;
  const area = document.createElement("textarea");
  area.className = "form-control";
  area.value = current;
  textEl.replaceWith(area);
  const saveBtn = document.createElement("button");
  saveBtn.className = "btn btn-sm btn-success mt-2";
  saveBtn.textContent = "Save";
  area.after(saveBtn);
  saveBtn.addEventListener("click", ()=>{
    post.text = area.value.trim();
    renderFeed();
  });
}
function deletePost(id){
  state.posts = state.posts.filter(p=>p.id !== id);
  renderFeed();
}

// Composer controls
const addPhotoBtn = byId("addPhotoBtn");
const addVideoBtn = byId("addVideoBtn");
const addMusicBtn = byId("addMusicBtn");
const photoInput  = byId("photoInput");
const videoUrlInput = byId("videoUrlInput");
const musicUrlInput = byId("musicUrlInput");
const publishBtn = byId("publishBtn");
const photoPreviewGallery = byId("photoPreviewGallery");

let pendingMedia = [];
let editingImageIndex = null;
let editingPostId = null; // id of post being edited (if any)

addPhotoBtn.addEventListener("click", ()=> photoInput.click());
addVideoBtn.addEventListener("click", ()=> {
  videoUrlInput.classList.remove("d-none");
  musicUrlInput.classList.add("d-none");
  videoUrlInput.focus();
});
addMusicBtn.addEventListener("click", ()=> {
  musicUrlInput.classList.remove("d-none");
  videoUrlInput.classList.add("d-none");
  musicUrlInput.focus();
});

// Cropper modal logic
const cropModal = new bootstrap.Modal(byId("photoCropModal"));
const cropImg = byId("cropImage");
let cropper = null;
let rotate = 0;

photoInput.addEventListener("change", (e)=>{
  const files = Array.from(e.target.files);
  if (!files.length) return;
  files.forEach((file, idx) => {
    const reader = new FileReader();
    reader.onload = () => {
      pendingMedia.push({ type: "image", src: reader.result });
      renderPhotoPreviewGallery();
    };
    reader.readAsDataURL(file);
  });
  photoInput.value = "";
function renderPhotoPreviewGallery() {
  photoPreviewGallery.innerHTML = "";
  pendingMedia.forEach((media, idx) => {
    const wrapper = document.createElement("div");
    wrapper.className = "photo-preview-item position-relative";
    wrapper.style.width = "90px";
    wrapper.style.height = "90px";
    wrapper.style.borderRadius = "8px";
    wrapper.style.overflow = "hidden";
    wrapper.style.border = "1px solid #ddd";
    wrapper.style.background = "#f8f9fa";
    wrapper.innerHTML = `<img src="${media.src}" style="width:100%;height:100%;object-fit:cover;">`;
    // Edit button
    const editBtn = document.createElement("button");
    editBtn.className = "btn btn-sm btn-outline-secondary position-absolute";
    editBtn.style.top = "4px";
    editBtn.style.right = "4px";
    editBtn.innerHTML = `<i class="bi bi-pencil"></i>`;
    editBtn.title = "Edit Image";
    editBtn.onclick = () => {
      editingImageIndex = idx;
      cropImg.src = media.src;
      setTimeout(() => {
        cropper?.destroy();
        cropper = new Cropper(cropImg, { viewMode: 1, dragMode: 'move', autoCropArea: 1, responsive: true });
        rotate = 0;
        cropModal.show();
      }, 20);
    };
    wrapper.appendChild(editBtn);
    // Remove button
    const removeBtn = document.createElement("button");
    removeBtn.className = "btn btn-sm btn-outline-danger position-absolute";
    removeBtn.style.bottom = "4px";
    removeBtn.style.right = "4px";
    removeBtn.innerHTML = `<i class="bi bi-x"></i>`;
    removeBtn.title = "Remove Image";
    removeBtn.onclick = () => {
      pendingMedia.splice(idx, 1);
      renderPhotoPreviewGallery();
    };
    wrapper.appendChild(removeBtn);
    photoPreviewGallery.appendChild(wrapper);
  });
}
});

byId("cropZoomIn").addEventListener("click", ()=> cropper?.zoom(0.1));
byId("cropZoomOut").addEventListener("click", ()=> cropper?.zoom(-0.1));
byId("cropRotate").addEventListener("click", ()=> { rotate = (rotate+90)%360; cropper?.rotate(90); });
byId("cropReset").addEventListener("click", ()=> { cropper?.reset(); rotate = 0; });

byId("confirmCropBtn").addEventListener("click", async ()=>{
  if(!cropper) return;

  // Check if this is an avatar crop or post photo crop
  if (isAvatarCrop) {
    // Avatar crop - save for profile creation
    const canvas = cropper.getCroppedCanvas({
      width: 400,
      height: 400,
      imageSmoothingQuality: "high"
    });
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    // Store for later use
    pendingAvatarDataURL = dataUrl;

    // Show preview
    avatarPreview.src = dataUrl;
    avatarPreviewSection.classList.remove('d-none');

    // Reset flag
    isAvatarCrop = false;
    cropModal.hide();
  } else if (isEditAvatarCrop) {
    // Edit avatar crop - save for profile update
    const canvas = cropper.getCroppedCanvas({
      width: 400,
      height: 400,
      imageSmoothingQuality: "high"
    });
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    // Store for later use
    editPendingAvatarDataURL = dataUrl;

    // Show preview
    editAvatarPreview.src = dataUrl;
    editAvatarPreviewSection.classList.remove('d-none');

    // Reset flag
    isEditAvatarCrop = false;
    cropModal.hide();
  } else {
    // Post photo crop - existing behavior
    const canvas = cropper.getCroppedCanvas({ maxWidth: 1600, maxHeight: 1600, imageSmoothingQuality:"high" });
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    if (editingImageIndex !== null && pendingMedia[editingImageIndex]) {
      pendingMedia[editingImageIndex].src = dataUrl;

      // If editing an existing post, persist change
      if (editingPostId) {
        try {
          // Prepare updated media array: updated images + non-image media from original post
          const postIndex = state.posts.findIndex(p => p.id === editingPostId);
          const original = postIndex !== -1 ? state.posts[postIndex] : null;
          const nonImages = original ? (original.media || []).filter(m => m.type !== 'image') : [];
          const updatedMedia = pendingMedia.concat(nonImages);

          // Indicate saving state briefly
          const oldPublishHTML = publishBtn.innerHTML;
          publishBtn.disabled = true;
          publishBtn.innerHTML = '<i class="bi bi-hourglass-split"></i>';

          const res = await FirebaseData.updatePost(editingPostId, { media: updatedMedia });
          if (res.success) {
            if (postIndex !== -1) state.posts[postIndex].media = updatedMedia;
            renderFeed();
          } else {
            alert('Failed to save edited image: ' + (res.error || 'unknown'));
          }

          publishBtn.disabled = false;
          publishBtn.innerHTML = oldPublishHTML;
        } catch (err) {
          console.error('Error saving edited post image:', err);
          alert('Error saving edited image.');
        }
        // clear editing context
        editingPostId = null;
      }

      editingImageIndex = null;
    }
    renderPhotoPreviewGallery();
    cropModal.hide();
  }
});

publishBtn.addEventListener("click", async ()=>{
  const text = byId("postText").value.trim();
  const vUrl = videoUrlInput.classList.contains("d-none") ? "" : videoUrlInput.value.trim();
  const mUrl = musicUrlInput.classList.contains("d-none") ? "" : musicUrlInput.value.trim();

  let media = [];
  if (pendingMedia.length) {
    media = pendingMedia.slice();
  }
  if(vUrl){
    const yt = parseYouTubeId(vUrl);
    const vi = parseVimeoId(vUrl);
    if(yt) media.push({ type:"video", provider:"youtube", url: vUrl });
    else if(vi) media.push({ type:"video", provider:"vimeo",  url: vUrl });
  }else if(mUrl){
    const prov = detectMusicProvider(mUrl);
    if(prov) media.push({ type:"music", provider: prov, url: mUrl });
  }

  if(!text && !media.length) return alert("Add some text or media.");

  const post = {
    id: crypto.randomUUID(),
    uid: state.currentUser.uid,
    userName: state.currentUser.firstName + " " + state.currentUser.lastName,
    avatar: state.currentUser.avatar,
    text,
    media,
    likes: 0, comments: [], ts: Date.now()
  };

  // Disable publish button while saving
  publishBtn.disabled = true;
  publishBtn.innerHTML = '<i class="bi bi-hourglass-split"></i>';

  // Save to Firebase (or local state in demo mode)
  if (window.FirebaseData && state.currentUser.uid !== "demo-1") {
    await FirebaseData.createPost(post);
  } else {
    state.posts.push(post);
    renderFeed();
  }

  // Reset composer
  byId("postText").value = "";
  pendingMedia = [];
  editingImageIndex = null;
  renderPhotoPreviewGallery();
  videoUrlInput.value = ""; videoUrlInput.classList.add("d-none");
  musicUrlInput.value = ""; musicUrlInput.classList.add("d-none");

  publishBtn.disabled = false;
  publishBtn.innerHTML = '<i class="bi bi-send-fill"></i>';
});

// -------- Create Profile Modal --------
const createProfileForm = byId("createProfileForm");
const createProfileSubmit = byId("createProfileSubmit");
const interestGrid = byId("interestGrid");
const interestCount = byId("interestCount");

function buildInterestGrid(){
  interestGrid.innerHTML = "";
  ALL_INTERESTS.forEach((name, idx)=>{
    const col = document.createElement("div");
    col.className = "col-6 col-md-4 col-lg-3";
    col.innerHTML = `
      <div class="form-check">
        <input class="form-check-input" type="checkbox" value="${name}" id="int-${idx}">
        <label class="form-check-label" for="int-${idx}">${name}</label>
      </div>`;
    interestGrid.appendChild(col);
  });
  updateInterestCount();
  interestGrid.addEventListener("change", updateInterestCount);
}
function updateInterestCount(){
  interestCount.textContent = $$("input.form-check-input:checked", interestGrid).length.toString();
}
buildInterestGrid();

// -------- Avatar Preview & Cropping for Profile Creation --------
const avatarFileInput = byId("avatarFileInput");
const avatarPreviewSection = byId("avatarPreviewSection");
const avatarPreview = byId("avatarPreview");
const editAvatarBtn = byId("editAvatarBtn");
let pendingAvatarDataURL = null;
let isAvatarCrop = false; // Flag to distinguish avatar crop from post photo crop

avatarFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    // Open crop modal for user to edit
    isAvatarCrop = true; // Set flag
    cropImg.src = reader.result;
    setTimeout(() => {
      cropper?.destroy();
      cropper = new Cropper(cropImg, {
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        responsive: true,
        aspectRatio: 1 // Force square crop for circular avatar
      });
      rotate = 0;
      cropModal.show();
    }, 20);
  };
  reader.readAsDataURL(file);
});

// Edit avatar button - reopen crop modal
editAvatarBtn.addEventListener("click", () => {
  if (pendingAvatarDataURL) {
    isAvatarCrop = true; // Set flag
    cropImg.src = pendingAvatarDataURL;
    setTimeout(() => {
      cropper?.destroy();
      cropper = new Cropper(cropImg, {
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        responsive: true,
        aspectRatio: 1
      });
      rotate = 0;
      cropModal.show();
    }, 20);
  }
});

// Reset avatar preview when modal is closed
byId("createProfileModal").addEventListener('hidden.bs.modal', () => {
  pendingAvatarDataURL = null;
  avatarPreviewSection.classList.add('d-none');
  avatarPreview.src = '';
  avatarFileInput.value = '';
  isAvatarCrop = false;
});

createProfileSubmit.addEventListener("click", async ()=>{
  // Form validation
  if(!createProfileForm.checkValidity()){
    createProfileForm.classList.add("was-validated");
    return;
  }
  const selected = $$("input.form-check-input:checked", interestGrid).map(i=>i.value);
  if(selected.length < 5){
    alert("Please select at least 5 interests.");
    return;
  }

  // Check if avatar was cropped
  if (!pendingAvatarDataURL) {
    alert("Please upload and crop your profile photo.");
    return;
  }

  const fd = new FormData(createProfileForm);

  const formData = {
    firstName: fd.get("firstName"),
    lastName: fd.get("lastName"),
    email: fd.get("email"),
    password: fd.get("password"),
    dob: fd.get("dob"),
    city: fd.get("city"),
    state: fd.get("state"),
    country: fd.get("country"),
    avatarDataURL: pendingAvatarDataURL // Use the cropped image
  };

  // Firebase Auth + Profile Creation
  createProfileSubmit.disabled = true;
  createProfileSubmit.textContent = "Creating...";

  const result = await FirebaseAuth.createUser(formData, selected);

  if (result.success) {
    alert("Profile created! Please check your email to verify your account.");
    state.currentUser = result.profile;
    hydrateProfile();
    buildInterests();

    // Subscribe to real-time feed updates and get real suggested friends
    if (window.FirebaseData) {
      FirebaseData.subscribeToFeed((posts) => {
        state.posts = posts;
        renderFeed();
      });

      // Get suggested friends from Firebase (real users)
      FirebaseData.getSuggestedFriends(result.profile.uid, result.profile.interests).then(suggested => {
        log('Got suggested friends from Firebase:', suggested.length);
        if (suggested && suggested.length > 0) {
          renderSuggestedFriends(suggested);
        } else {
          // Fallback to mock data if no real users found
          buildSuggestions();
        }
      }).catch(error => {
        log('Error getting suggested friends:', error);
        buildSuggestions(); // Fallback to mock data
      });

      // Subscribe to real-time friend request updates
      db.collection('users').doc(result.profile.uid).onSnapshot((doc) => {
        if (doc.exists) {
          const data = doc.data();
          state.currentUser.friendRequests = data.friendRequests || 0;
          state.currentUser.messages = data.messages || 0;

          // Update badges
          const friendReqBadge = document.getElementById('friendReqCount');
          const msgBadge = document.getElementById('msgCount');
          if (friendReqBadge) {
            friendReqBadge.textContent = state.currentUser.friendRequests;
            friendReqBadge.className = state.currentUser.friendRequests > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
          }
          if (msgBadge) {
            msgBadge.textContent = state.currentUser.messages;
            msgBadge.className = state.currentUser.messages > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
          }
        }
      });
    } else {
      // No Firebase - use mock data
      buildSuggestions();
    }

    // Update auth buttons to show user is signed in
    if (window.updateAuthButtons) window.updateAuthButtons();

    // Close the modal
    bootstrap.Modal.getInstance(byId("createProfileModal")).hide();

    // Navigate to user's dashboard using proper routing
    const username = (result.profile.firstName + result.profile.lastName).replace(/\s+/g, '');
    window.history.pushState({}, '', `/${username}/Dashboard`);
    handlePathRoute();
  } else {
    alert("Error creating profile: " + result.error);
  }

  createProfileSubmit.disabled = false;
  createProfileSubmit.textContent = "Create Profile";
});

// -------- Sign In --------
byId("signInSubmit").addEventListener("click", async ()=>{
  const form = byId("signInForm");
  if(!form.checkValidity()){
    form.classList.add("was-validated");
    return;
  }

  const fd = new FormData(form);
  const email = fd.get("email");
  const password = fd.get("password");

  const signInBtn = byId("signInSubmit");
  signInBtn.disabled = true;
  signInBtn.textContent = "Signing in...";

  const result = await FirebaseAuth.signIn(email, password);

  if (result.success) {
    state.currentUser = result.profile;
    hydrateProfile();
    buildInterests();
    buildSuggestions();

    // Subscribe to real-time feed updates
    FirebaseData.subscribeToFeed((posts) => {
      state.posts = posts;
      renderFeed();
    });

    // Subscribe to real-time friend request count updates
    db.collection('users').doc(result.profile.uid).onSnapshot((doc) => {
      if (doc.exists) {
        const data = doc.data();
        state.currentUser.friendRequests = data.friendRequests || 0;
        state.currentUser.messages = data.messages || 0;

        // Update badges
        const friendReqBadge = document.getElementById('friendReqCount');
        const msgBadge = document.getElementById('msgCount');
        if (friendReqBadge) {
          friendReqBadge.textContent = state.currentUser.friendRequests;
          friendReqBadge.className = state.currentUser.friendRequests > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
        }
        if (msgBadge) {
          msgBadge.textContent = state.currentUser.messages;
          msgBadge.className = state.currentUser.messages > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
        }
      }
    });

    // Get suggested friends
    const suggested = await FirebaseData.getSuggestedFriends(result.profile.uid, result.profile.interests);
    renderSuggestedFriends(suggested);

    // Load live news feed for signed-in user
    loadNewsDemo();

    // Update navbar buttons
    if (window.updateAuthButtons) window.updateAuthButtons();

    // Enter dashboard with dark theme for authenticated users
    document.body.classList.add('tf-bg');
    document.body.classList.remove('landing-mode', 'demo-mode');
    bootstrap.Modal.getInstance(byId("signInModal")).hide();
    landing.classList.add("d-none");
    dashboard.classList.remove("d-none");
  } else {
    alert("Error signing in: " + result.error);
  }

  signInBtn.disabled = false;
  signInBtn.textContent = "Sign In";
});

// -------- Edit Profile Modal --------
const editInterestGrid = byId("editInterestGrid");
const editInterestCount = byId("editInterestCount");
let editPendingAvatarDataURL = null;
let isEditAvatarCrop = false;

// Build edit interest grid
function buildEditInterestGrid(){
  editInterestGrid.innerHTML = "";
  ALL_INTERESTS.forEach((name, idx)=>{
    const col = document.createElement("div");
    col.className = "col-6 col-md-4 col-lg-3";
    col.innerHTML = `
      <div class="form-check">
        <input class="form-check-input" type="checkbox" value="${name}" id="edit-int-${idx}">
        <label class="form-check-label" for="edit-int-${idx}">${name}</label>
      </div>`;
    editInterestGrid.appendChild(col);
  });
  updateEditInterestCount();
  editInterestGrid.addEventListener("change", updateEditInterestCount);
}
function updateEditInterestCount(){
  editInterestCount.textContent = $$("input.form-check-input:checked", editInterestGrid).length.toString();
}
buildEditInterestGrid();

// Edit Profile button - open Edit Profile modal with pre-filled data
byId("editProfileBtn").addEventListener("click", ()=>{
  if (!state.currentUser) return;

  // Populate form fields with current user data
  byId("editFirstName").value = state.currentUser.firstName || '';
  byId("editLastName").value = state.currentUser.lastName || '';
  byId("editDob").value = state.currentUser.dob || '';
  byId("editCity").value = state.currentUser.city || '';
  byId("editState").value = state.currentUser.state || '';
  byId("editCountry").value = state.currentUser.country || '';

  // Show current avatar
  byId("editCurrentAvatar").src = state.currentUser.avatar;

  // Pre-select interests
  const current = new Set(state.currentUser?.interests || []);
  $$("input.form-check-input", editInterestGrid).forEach(cb=> cb.checked = current.has(cb.value));
  updateEditInterestCount();

  // Reset new avatar preview
  editPendingAvatarDataURL = null;
  byId("editAvatarPreviewSection").classList.add('d-none');

  // Show modal
  const m = new bootstrap.Modal(byId("editProfileModal"));
  m.show();
});

// Handle avatar upload for edit profile
const editAvatarFileInput = byId("editAvatarFileInput");
const editAvatarPreviewSection = byId("editAvatarPreviewSection");
const editAvatarPreview = byId("editAvatarPreview");
const editAvatarEditBtn = byId("editAvatarEditBtn");

editAvatarFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    isEditAvatarCrop = true;
    cropImg.src = reader.result;
    setTimeout(() => {
      cropper?.destroy();
      cropper = new Cropper(cropImg, {
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        responsive: true,
        aspectRatio: 1
      });
      rotate = 0;
      cropModal.show();
    }, 20);
  };
  reader.readAsDataURL(file);
});

editAvatarEditBtn.addEventListener("click", () => {
  if (editPendingAvatarDataURL) {
    isEditAvatarCrop = true;
    cropImg.src = editPendingAvatarDataURL;
    setTimeout(() => {
      cropper?.destroy();
      cropper = new Cropper(cropImg, {
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 1,
        responsive: true,
        aspectRatio: 1
      });
      rotate = 0;
      cropModal.show();
    }, 20);
  }
});

// Update Profile submit handler
byId("updateProfileSubmit").addEventListener("click", async ()=>{
  const selected = $$("input.form-check-input:checked", editInterestGrid).map(i=>i.value);
  if(selected.length < 5){
    alert("Please select at least 5 interests.");
    return;
  }

  const fd = new FormData(byId("editProfileForm"));

  const updates = {
    firstName: fd.get("firstName"),
    lastName: fd.get("lastName"),
    dob: fd.get("dob"),
    city: fd.get("city"),
    state: fd.get("state"),
    country: fd.get("country"),
    interests: selected
  };

  // If new avatar was uploaded
  if (editPendingAvatarDataURL) {
    updates.avatarDataURL = editPendingAvatarDataURL;
  }

  const updateBtn = byId("updateProfileSubmit");
  updateBtn.disabled = true;
  updateBtn.textContent = "Updating...";

  // Update in Firebase
  if (window.FirebaseAuth && window.db && state.currentUser.uid !== 'demo-1') {
    try {
      // If avatar updated, upload to storage
      if (updates.avatarDataURL) {
        const avatarRef = storage.ref(`avatars/${state.currentUser.uid}`);
        const avatarSnapshot = await avatarRef.putString(updates.avatarDataURL, 'data_url');
        const avatarURL = await avatarSnapshot.ref.getDownloadURL();
        updates.avatar = avatarURL;
        delete updates.avatarDataURL;
      }

      // Update user document
      await db.collection('users').doc(state.currentUser.uid).update(updates);

      // Update local state
      Object.assign(state.currentUser, updates);
      hydrateProfile();
      buildInterests();

      alert("Profile updated successfully!");
      bootstrap.Modal.getInstance(byId("editProfileModal")).hide();
    } catch (error) {
      console.error('Error updating profile:', error);
      alert("Failed to update profile: " + error.message);
    }
  } else {
    // Demo mode - just update local state
    Object.assign(state.currentUser, updates);
    if (updates.avatarDataURL) {
      state.currentUser.avatar = updates.avatarDataURL;
    }
    hydrateProfile();
    buildInterests();
    alert("Profile updated! (Demo mode - changes not saved)");
    bootstrap.Modal.getInstance(byId("editProfileModal")).hide();
  }

  updateBtn.disabled = false;
  updateBtn.textContent = "Update Profile";
});

// Edit Interests button - still uses create modal for quick interest updates
byId("editInterestsBtn").addEventListener("click", ()=>{
  const current = new Set(state.currentUser?.interests || []);
  $$("input.form-check-input", interestGrid).forEach(cb=> cb.checked = current.has(cb.value));
  const m = new bootstrap.Modal(byId("createProfileModal"));
  m.show();
});

// View Profile button in dashboard sidebar
byId("viewProfileBtn").addEventListener("click", ()=>{
  if (state.currentUser) {
    showProfileView(state.currentUser);
  }
});

// Back to Dashboard button in profile view
byId("pvBackBtn").addEventListener("click", ()=>{
  if (state.currentUser) {
    const username = (state.currentUser.firstName + state.currentUser.lastName).replace(/\s+/g, '');
    location.hash = `#/${username}/Dashboard`;
  } else {
    location.hash = '#/Home';
  }
  window.scrollTo({top: 0, behavior: 'smooth'});
});

// -------- Friend Requests Modal --------
const friendRequestsModal = document.getElementById('friendRequestsModal');
if (friendRequestsModal) {
  friendRequestsModal.addEventListener('show.bs.modal', async () => {
    const listContainer = document.getElementById('friendRequestsList');

    if (!state.currentUser || state.currentUser.uid === 'demo-1') {
      // Demo mode - show demo requests
      listContainer.innerHTML = `
        <div class="list-group-item">
          <div class="d-flex align-items-center gap-3">
            <img src="https://i.pravatar.cc/150?img=8" class="rounded-circle" width="48" height="48">
            <div class="flex-grow-1">
              <div class="fw-semibold">Taylor Smith</div>
              <div class="small text-muted">Wants to connect with you</div>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm btn-success">Accept</button>
              <button class="btn btn-sm btn-outline-secondary">Decline</button>
            </div>
          </div>
        </div>
        <div class="list-group-item">
          <div class="d-flex align-items-center gap-3">
            <img src="https://i.pravatar.cc/150?img=28" class="rounded-circle" width="48" height="48">
            <div class="flex-grow-1">
              <div class="fw-semibold">Jordan Martinez</div>
              <div class="small text-muted">Wants to connect with you</div>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm btn-success">Accept</button>
              <button class="btn btn-sm btn-outline-secondary">Decline</button>
            </div>
          </div>
        </div>
        <div class="list-group-item">
          <div class="d-flex align-items-center gap-3">
            <img src="https://i.pravatar.cc/150?img=45" class="rounded-circle" width="48" height="48">
            <div class="flex-grow-1">
              <div class="fw-semibold">Casey Johnson</div>
              <div class="small text-muted">Wants to connect with you</div>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm btn-success">Accept</button>
              <button class="btn btn-sm btn-outline-secondary">Decline</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // Load real friend requests from Firebase
    listContainer.innerHTML = '<div class="list-group-item text-center"><div class="spinner-border spinner-border-sm"></div> Loading...</div>';

    try {
      const requestsSnapshot = await db.collection('friendRequests')
        .where('to', '==', state.currentUser.uid)
        .where('status', '==', 'pending')
        .get();

      if (requestsSnapshot.empty) {
        listContainer.innerHTML = '<div class="list-group-item text-center text-muted">No friend requests</div>';
        return;
      }

      listContainer.innerHTML = '';
      requestsSnapshot.forEach(doc => {
        const request = doc.data();
        // Always fetch sender info for name/photo if missing
        db.collection('users').doc(request.from).get().then(userDoc => {
          let avatar = request.fromAvatar || '';
          let name = request.fromName || '';
          if (userDoc.exists) {
            const user = userDoc.data();
            avatar = user.avatar || avatar;
            name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || name;
          }
          const item = document.createElement('div');
          item.className = 'list-group-item';
          item.innerHTML = `
            <div class="d-flex align-items-center gap-3">
              <img src="${avatar}" class="rounded-circle" width="48" height="48">
              <div class="flex-grow-1">
                <div class="fw-semibold">${name}</div>
                <div class="small text-muted">Wants to connect with you</div>
              </div>
              <div class="btn-group">
                <button class="btn btn-sm btn-success" data-action="accept" data-request-id="${doc.id}">Accept</button>
                <button class="btn btn-sm btn-outline-secondary" data-action="decline" data-request-id="${doc.id}">Decline</button>
              </div>
            </div>
          `;

          // Handle accept/decline
          item.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', async () => {
              const action = btn.dataset.action;
              const requestId = btn.dataset.requestId;

              btn.disabled = true;
              btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';

              try {
                // Only allow receiver to accept/decline
                if (state.currentUser.uid !== request.to) {
                  throw new Error('Only the recipient can respond to this request.');
                }
                if (action === 'accept') {
                  // Add sender to current user's friends array
                  await db.collection('users').doc(state.currentUser.uid).update({
                    friends: firebase.firestore.FieldValue.arrayUnion(request.from)
                  });
                  // To add current user to sender's friends array, use a Cloud Function
                  // (see functions/index.js for implementation)
                }
                // Only update status field in friendRequests
                await db.collection('friendRequests').doc(requestId).update({
                  status: action === 'accept' ? 'accepted' : 'declined'
                });

                // Remove item from list
                item.remove();

                // If no more requests, show empty state
                if (listContainer.children.length === 0) {
                  listContainer.innerHTML = '<div class="list-group-item text-center text-muted">No friend requests</div>';
                }
              } catch (error) {
                console.error('Error handling friend request:', error);
                alert('Failed to process request. Please try again.');
                btn.disabled = false;
                btn.textContent = action === 'accept' ? 'Accept' : 'Decline';
              }
            });
          });

          listContainer.appendChild(item);
        });
      });
    } catch (error) {
      console.error('Error loading friend requests:', error);
      listContainer.innerHTML = '<div class="list-group-item text-danger">Error loading friend requests</div>';
    }
  });
}

// --- Bootstrap Toast Helper ---
function showToast(message, type = 'info') {
  const toastContainer = document.getElementById('toastContainer');
  if (!toastContainer) return;
  const toast = document.createElement('div');
  toast.className = `toast align-items-center text-bg-${type} border-0 show`;
  toast.role = 'alert';
  toast.ariaLive = 'assertive';
  toast.ariaAtomic = 'true';
  toast.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  `;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// --- Friend Request Handlers ---
async function handleAddFriend(targetUserUid) {
  const currentUserUid = window.auth.currentUser?.uid;
  if (!currentUserUid) {
    showToast('You must be signed in to add friends.', 'danger');
    return;
  }
  const result = await FirebaseAuth.sendFriendRequest(currentUserUid, targetUserUid);
  if (result.success) {
    showToast('Friend request sent!', 'success');
  } else {
    showToast('Failed to send friend request: ' + result.error, 'danger');
  }
}

async function handleAcceptFriend(requesterUid) {
  const currentUserUid = window.auth.currentUser?.uid;
  const result = await FirebaseAuth.acceptFriendRequest(currentUserUid, requesterUid);
  if (result.success) {
    showToast('Friend request accepted!', 'success');
    showFriendRequests();
  } else {
    showToast('Failed to accept friend request: ' + result.error, 'danger');
  }
}

async function handleRejectFriend(requesterUid) {
  const currentUserUid = window.auth.currentUser?.uid;
  const result = await FirebaseAuth.rejectFriendRequest(currentUserUid, requesterUid);
  if (result.success) {
    showToast('Friend request rejected.', 'info');
    showFriendRequests();
  } else {
    showToast('Failed to reject friend request: ' + result.error, 'danger');
  }
}

// --- Render Friend Requests (Bootstrap List Group) ---
async function showFriendRequests() {
  if (!state.currentUser || !state.currentUser.uid) {
    const container = document.getElementById('friendRequestsList');
    if (container) {
      container.innerHTML = '<div class="text-muted">Sign in to view friend requests.</div>';
    }
    const friendReqBadge = document.getElementById('friendReqCount');
    if (friendReqBadge) {
      friendReqBadge.textContent = 0;
      friendReqBadge.className = 'badge text-bg-secondary';
    }
    return;
  }
  const profile = await FirebaseAuth.getCurrentUserProfile();
  const container = document.getElementById('friendRequestsList');
  if (!container) return;
  container.innerHTML = '';
  // Load friend requests from friendRequests collection
  const requestsSnapshot = await db.collection('friendRequests')
    .where('to', '==', state.currentUser.uid)
    .where('status', '==', 'pending')
    .get();

  // Update badge tally using count of pending requests
  const friendReqBadge = document.getElementById('friendReqCount');
  const pendingCount = requestsSnapshot.size;
  if (friendReqBadge) {
    friendReqBadge.textContent = pendingCount;
    friendReqBadge.className = pendingCount > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
  }

  if (requestsSnapshot.empty) {
    container.innerHTML = '<div class="text-muted">No pending friend requests.</div>';
    return;
  }

  requestsSnapshot.forEach((doc) => {
    const request = doc.data();
    // Always fetch sender info for name/photo
    db.collection('users').doc(request.from).get().then(userDoc => {
      let avatar = '';
      let name = '';
      if (userDoc.exists) {
        const user = userDoc.data();
        avatar = user.avatar || '';
        name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else {
        avatar = request.fromAvatar || '';
        name = request.fromName || 'Unknown';
      }
      const item = document.createElement('div');
      item.className = 'list-group-item d-flex align-items-center justify-content-between';
      item.innerHTML = `
        <div class="d-flex align-items-center gap-2">
          <img src="${avatar}" alt="avatar" class="rounded-circle" style="width:32px;height:32px;object-fit:cover;">
          <span>${name}</span>
        </div>
        <div>
          <button class="btn btn-success btn-sm me-2" data-action="accept" data-request-id="${doc.id}" data-from-uid="${request.from}">Accept</button>
          <button class="btn btn-outline-danger btn-sm" data-action="reject" data-request-id="${doc.id}" data-from-uid="${request.from}">Reject</button>
        </div>
      `;

      // Accept/Reject handlers
      item.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const action = btn.dataset.action;
          const requestId = btn.dataset.requestId;
          const fromUid = btn.dataset.fromUid;
          btn.disabled = true;
          btn.textContent = action === 'accept' ? 'Accepted' : 'Rejected';
          try {
            if (action === 'accept') {
              // Add each user to the other's friends array
              await db.collection('users').doc(state.currentUser.uid).update({
                friends: firebase.firestore.FieldValue.arrayUnion(fromUid)
              });
              await db.collection('users').doc(fromUid).update({
                friends: firebase.firestore.FieldValue.arrayUnion(state.currentUser.uid)
              });
            }
            // Only update friendRequests if allowed by rules
            await db.collection('friendRequests').doc(requestId).update({
              status: action === 'accept' ? 'accepted' : 'declined'
            });
            item.remove();
            // Update badge tally after action
            const newCount = container.children.length - 1;
            if (friendReqBadge) {
              friendReqBadge.textContent = newCount > 0 ? newCount : 0;
              friendReqBadge.className = newCount > 0 ? 'badge text-bg-success' : 'badge text-bg-secondary';
            }
            if (container.children.length === 1) {
              container.innerHTML = '<div class="text-muted">No pending friend requests.</div>';
            }
          } catch (error) {
            console.error('Error handling friend request:', error);
            btn.disabled = false;
            btn.textContent = action === 'accept' ? 'Accept' : 'Reject';
          }
        });
      });
      container.appendChild(item);
    });
  });
}

// --- Call showFriendRequests on page load or after actions ---
document.addEventListener('DOMContentLoaded', showFriendRequests);
