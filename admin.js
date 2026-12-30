
const configured = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_URL.startsWith("YOUR_") &&
  !window.SUPABASE_ANON_KEY.startsWith("YOUR_");

const client = configured
  ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
  : null;

const loginPanel = document.getElementById("loginPanel");
const editorPanel = document.getElementById("editorPanel");
const loginStatus = document.getElementById("loginStatus");
const editorStatus = document.getElementById("editorStatus");
const form = document.getElementById("blogForm");

let currentUser = null;

// Connect the rich text editor
const quill = new Quill("#editor", {
  theme: "snow",
  modules: {
    toolbar: "#toolbar"
  },
  placeholder: "Write your article here..."
});

if (!client) {
  loginStatus.textContent = "First add your Supabase URL and anon key to config.js.";
}

// Clean formatted HTML before saving or displaying it
function cleanHTML(html) {
  return DOMPurify.sanitize(html || "");
}

async function refreshSession() {
  if (!client) return;

  const { data } = await client.auth.getSession();
  currentUser = data.session?.user || null;
  showDashboard();
}

function showDashboard() {
  loginPanel.hidden = !!currentUser;
  editorPanel.hidden = !currentUser;

  if (currentUser) loadPosts();
}

// Login
document.getElementById("loginButton").addEventListener("click", async () => {
  if (!client) return;

  loginStatus.textContent = "Signing in...";

  const { error } = await client.auth.signInWithPassword({
    email: document.getElementById("email").value,
    password: document.getElementById("password").value
  });

  loginStatus.textContent = error ? error.message : "Signed in.";
  await refreshSession();
});

// Logout
document.getElementById("logoutButton").addEventListener("click", async () => {
  await client.auth.signOut();
  currentUser = null;
  showDashboard();
});

// Clear form
document.getElementById("clearButton").addEventListener("click", () => {
  form.reset();
  quill.setText("");
  document.getElementById("postId").value = "";
  editorStatus.textContent = "";
});

// Escape normal text
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Load blog posts
async function loadPosts() {
  const list = document.getElementById("postList");

  const { data, error } = await client
    .from("blogs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = error.message;
    return;
  }

  list.innerHTML = data.length ? data.map(p => `
    <div class="admin-post">
      <span>${esc(p.title)} ${p.published ? "— Published" : "— Draft"}</span>
      <span>
        <button data-edit="${esc(p.id)}">Edit</button>
        <button data-delete="${esc(p.id)}">Delete</button>
      </span>
    </div>
  `).join("") : '<p class="status">You have not written any blogs yet.</p>';

  // Edit blog
  list.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const p = data.find(x => x.id === button.dataset.edit);

      document.getElementById("postId").value = p.id;
      document.getElementById("title").value = p.title;
      document.getElementById("summary").value = p.summary || "";
      document.getElementById("published").checked = p.published;

      // Load old article into the rich text editor
      const content = p.content || "";

      if (/<[a-z][\s\S]*>/i.test(content)) {
        quill.clipboard.dangerouslyPasteHTML(cleanHTML(content));
      } else {
        quill.setText(content);
      }

      editorStatus.textContent = "Editing: " + p.title;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Delete blog
  list.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Delete this blog post?")) return;

      const { error } = await client
        .from("blogs")
        .delete()
        .eq("id", button.dataset.delete);

      if (error) {
        editorStatus.textContent = error.message;
      } else {
        editorStatus.textContent = "Blog deleted.";
        loadPosts();
      }
    });
  });
}

// Save blog
form.addEventListener("submit", async event => {
  event.preventDefault();

  editorStatus.textContent = "Saving...";

  const articleText = quill.getText().trim();

  if (!articleText) {
    editorStatus.textContent = "Please write your article first.";
    return;
  }

  let imageUrl = null;

  const id = document.getElementById("postId").value;
  const chosenFile = document.getElementById("image").files[0];

  // Upload featured picture
  if (chosenFile) {
    const safeName = chosenFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${currentUser.id}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await client.storage
      .from("blog-images")
      .upload(path, chosenFile, { upsert: false });

    if (uploadError) {
      editorStatus.textContent = "Image upload failed: " + uploadError.message;
      return;
    }

    const { data } = client.storage
      .from("blog-images")
      .getPublicUrl(path);

    imageUrl = data.publicUrl;
  }

  const post = {
    title: document.getElementById("title").value.trim(),
    summary: document.getElementById("summary").value.trim(),
    content: cleanHTML(quill.root.innerHTML),
    published: document.getElementById("published").checked,
    author_id: currentUser.id
  };

  if (imageUrl) {
    post.image_url = imageUrl;
  }

  const result = id
    ? await client.from("blogs").update(post).eq("id", id)
    : await client.from("blogs").insert(post);

  if (result.error) {
    editorStatus.textContent = result.error.message;
    return;
  }

  editorStatus.textContent = "Blog saved successfully.";

  form.reset();
  quill.setText("");
  document.getElementById("postId").value = "";

  loadPosts();
});

refreshSession();
