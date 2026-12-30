
const hasConfig = window.SUPABASE_URL &&
  window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_URL.startsWith("YOUR_") &&
  !window.SUPABASE_ANON_KEY.startsWith("YOUR_");

const db = hasConfig
  ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
  : null;

document.getElementById("year").textContent = new Date().getFullYear();

const themeToggle = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("vicarinda-theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

function updateThemeIcon() {
  themeToggle.innerHTML = document.body.classList.contains("dark")
    ? '<i class="ri-sun-line"></i>'
    : '<i class="ri-moon-line"></i>';
}

updateThemeIcon();

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  localStorage.setItem(
    "vicarinda-theme",
    document.body.classList.contains("dark") ? "dark" : "light"
  );

  updateThemeIcon();
});

const blogGrid = document.getElementById("blogGrid");
const dialog = document.getElementById("articleDialog");

document.getElementById("closeArticle").addEventListener("click", () => {
  dialog.close();
});

// Display a complete article
function openArticle(post) {
  const safeImage = post.image_url
    ? `<img src="${escapeHtml(post.image_url)}" alt="">`
    : "";

  const safeContent = DOMPurify.sanitize(post.content || "");

  document.getElementById("articleContent").innerHTML =
    `<p class="eyebrow">KNOWLEDGE & IDEAS</p>
     <h2>${escapeHtml(post.title)}</h2>
     ${safeImage}
     <p>${escapeHtml(post.summary || "")}</p>
     <div class="article-body">${safeContent}</div>`;

  dialog.showModal();
}

// Protect normal text
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Load published articles
async function loadBlogs() {
  if (!db) {
    blogGrid.innerHTML =
      '<p class="empty-state">Your website design is ready. Add your Supabase settings in config.js, then create your first post in the admin dashboard.</p>';
    return;
  }

  const { data, error } = await db
    .from("blogs")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    blogGrid.innerHTML =
      `<p class="empty-state">Could not load blogs: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data.length) {
    blogGrid.innerHTML =
      '<p class="empty-state">No blogs published yet. Visit the admin dashboard to write your first post.</p>';
    return;
  }

  blogGrid.innerHTML = data.map((post, index) => `
    <article class="blog-card">
      ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" alt="">` : ""}

      <div class="blog-card-body">
        <p class="eyebrow">ARTICLE ${String(index + 1).padStart(2, "0")}</p>

        <h3>${escapeHtml(post.title)}</h3>

        <p>${escapeHtml(post.summary || "")}</p>

        <button type="button" data-post="${escapeHtml(post.id)}">
          Read article <i class="ri-arrow-right-line"></i>
        </button>
      </div>
    </article>
  `).join("");

  blogGrid.querySelectorAll("[data-post]").forEach(button => {
    button.addEventListener("click", () => {
      const post = data.find(p => p.id === button.dataset.post);
      openArticle(post);
    });
  });
}

loadBlogs();
