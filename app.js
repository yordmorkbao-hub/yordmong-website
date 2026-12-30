
const hasConfig = window.SUPABASE_URL &&
  window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_URL.startsWith("YOUR_") &&
  !window.SUPABASE_ANON_KEY.startsWith("YOUR_");

const db = hasConfig
  ? window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_ANON_KEY
    )
  : null;

// Main elements
const year = document.getElementById("year");
const themeToggle = document.getElementById("themeToggle");
const blogGrid = document.getElementById("blogGrid");

const homeSection = document.getElementById("home");
const blogsSection = document.getElementById("blogs");
const projectsSection = document.getElementById("projects");

const articlePage = document.getElementById("articlePage");
const articleContent = document.getElementById("articleContent");
const backToBlogs = document.getElementById("backToBlogs");

let previousScrollPosition = 0;

if (year) {
  year.textContent = new Date().getFullYear();
}

// Dark mode
const savedTheme = localStorage.getItem("vicarinda-theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

function updateThemeIcon() {
  if (!themeToggle) return;

  themeToggle.innerHTML = document.body.classList.contains("dark")
    ? '<i class="ri-sun-line"></i>'
    : '<i class="ri-moon-line"></i>';
}

updateThemeIcon();

themeToggle?.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  localStorage.setItem(
    "vicarinda-theme",
    document.body.classList.contains("dark") ? "dark" : "light"
  );

  updateThemeIcon();
});

// Protect normal text
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

// Show normal website again
function showMainPage() {
  homeSection.hidden = false;
  blogsSection.hidden = false;
  projectsSection.hidden = false;
  articlePage.hidden = true;
}

// Open full article
function openArticle(post) {

  // Remember the current reading position
  previousScrollPosition = window.scrollY;

  const safeImage = post.image_url
    ? `<img src="${escapeHtml(post.image_url)}" alt="${escapeHtml(post.title)}">`
    : "";

  const safeContent = window.DOMPurify
    ? window.DOMPurify.sanitize(post.content || "")
    : `<p>${escapeHtml(post.content || "")}</p>`;

  articleContent.innerHTML = `
    <p class="eyebrow">KNOWLEDGE &amp; IDEAS</p>

    <h2>${escapeHtml(post.title)}</h2>

    ${safeImage}

    <p>${escapeHtml(post.summary || "")}</p>

    <div class="article-body">
      ${safeContent}
    </div>
  `;

  // Hide other sections
  homeSection.hidden = true;
  blogsSection.hidden = true;
  projectsSection.hidden = true;

  // Show article only
  articlePage.hidden = false;

  // Do not automatically scroll to the top
}

// Go back to blog list
backToBlogs?.addEventListener("click", () => {
  showMainPage();

  // Return to the previous reading position
  window.scrollTo({
    top: previousScrollPosition,
    behavior: "auto"
  });
});

// Navbar navigation while reading an article
document.querySelectorAll('.navbar a[href^="#"]').forEach(link => {
  link.addEventListener("click", event => {
    if (articlePage.hidden) return;

    event.preventDefault();

    const targetId = link.getAttribute("href").substring(1);

    showMainPage();

    document.getElementById(targetId)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});

// Load published blogs
async function loadBlogs() {
  if (!db) {
    blogGrid.innerHTML = `
      <p class="empty-state">
        Add your Supabase settings in config.js to load your blogs.
      </p>
    `;
    return;
  }

  const { data, error } = await db
    .from("blogs")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    blogGrid.innerHTML = `
      <p class="empty-state">
        Could not load blogs: ${escapeHtml(error.message)}
      </p>
    `;
    return;
  }

  if (!data || data.length === 0) {
    blogGrid.innerHTML = `
      <p class="empty-state">
        No blogs published yet.
      </p>
    `;
    return;
  }

  blogGrid.innerHTML = data.map((post, index) => `
    <article
      class="blog-card"
      data-post="${index}"
      tabindex="0"
      role="button"
      aria-label="Read ${escapeHtml(post.title)}"
    >
      ${
        post.image_url
          ? `<img src="${escapeHtml(post.image_url)}" alt="${escapeHtml(post.title)}">`
          : ""
      }

      <div class="blog-card-body">
        <p class="eyebrow">
          ARTICLE ${String(index + 1).padStart(2, "0")}
        </p>

        <h3>${escapeHtml(post.title)}</h3>

        <p>${escapeHtml(post.summary || "")}</p>
      </div>
    </article>
  `).join("");

  // Make the whole card clickable
  blogGrid.querySelectorAll(".blog-card").forEach(card => {

    const openThisPost = () => {
      const post = data[Number(card.dataset.post)];

      if (post) {
        openArticle(post);
      }
    };

    card.addEventListener("click", openThisPost);

    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openThisPost();
      }
    });

  });
}

loadBlogs();
