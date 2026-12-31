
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

// Register paragraph formatting tools
const Parchment = Quill.import("parchment");

const lineHeightFormat = new Parchment.Attributor.Style(
  "lineheight",
  "line-height",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: ["1", "1.15", "1.5", "1.75", "2"]
  }
);

const paragraphSpacingFormat = new Parchment.Attributor.Style(
  "paragraphspacing",
  "margin-bottom",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: ["0px", "8px", "12px", "16px", "24px", "32px"]
  }
);

const paragraphShadingFormat = new Parchment.Attributor.Style(
  "paragraphshading",
  "background-color",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: [
      "#ffffff",
      "#f1f5f9",
      "#fef3c7",
      "#dcfce7",
      "#dbeafe",
      "#fce7f3"
    ]
  }
);

Quill.register(lineHeightFormat, true);
Quill.register(paragraphSpacingFormat, true);
// Register paragraph formatting tools
const Parchment = Quill.import("parchment");

const lineHeightFormat = new Parchment.StyleAttributor(
  "lineheight",
  "line-height",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: ["1", "1.15", "1.5", "1.75", "2"]
  }
);

const paragraphSpacingFormat = new Parchment.StyleAttributor(
  "paragraphspacing",
  "margin-bottom",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: ["0px", "8px", "12px", "16px", "24px", "32px"]
  }
);

const paragraphShadingFormat = new Parchment.StyleAttributor(
  "paragraphshading",
  "background-color",
  {
    scope: Parchment.Scope.BLOCK,
    whitelist: [
      "#ffffff",
      "#f1f5f9",
      "#fef3c7",
      "#dcfce7",
      "#dbeafe",
      "#fce7f3"
    ]
  }
);

Quill.register(lineHeightFormat, true);
Quill.register(paragraphSpacingFormat, true);
Quill.register(paragraphShadingFormat, true);

// Connect the rich text editor
const quill = new Quill("#editor", {
  theme: "snow",
  modules: {
    toolbar: {
      container: "#toolbar",
      handlers: {
        image: uploadArticleImage,
        video: insertVideo
      }
    },
    history: {
      delay: 1000,
      maxStack: 100,
      userOnly: true
    }
  },
  placeholder: "Write your article here..."
});

// Supabase configuration message
if (!client) {
  loginStatus.textContent =
    "First add your Supabase URL and anon key to config.js.";
}

// Clean HTML
function cleanHTML(html) {
  return DOMPurify.sanitize(html || "");
}

// Dashboard session
async function refreshSession() {
  if (!client) return;

  const { data } = await client.auth.getSession();

  currentUser = data.session?.user || null;

  showDashboard();
}

function showDashboard() {
  loginPanel.hidden = !!currentUser;
  editorPanel.hidden = !currentUser;

  if (currentUser) {
    loadPosts();
  }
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
  if (!client) return;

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

// Undo
document.getElementById("undoButton").addEventListener("click", () => {
  quill.history.undo();
});

// Redo
document.getElementById("redoButton").addEventListener("click", () => {
  quill.history.redo();
});

// Upload an image inside the article
async function uploadArticleImage() {
  if (!client || !currentUser) {
    editorStatus.textContent = "Please log in first.";
    return;
  }

  const picker = document.createElement("input");

  picker.type = "file";
  picker.accept = "image/*";

  picker.addEventListener("change", async () => {
    const file = picker.files[0];

    if (!file) return;

    editorStatus.textContent = "Uploading article image...";

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

    const path = `${currentUser.id}/${Date.now()}-${safeName}`;

    const { error } = await client.storage
      .from("blog-images")
      .upload(path, file, { upsert: false });

    if (error) {
      editorStatus.textContent = "Image upload failed: " + error.message;
      return;
    }

    const { data } = client.storage
      .from("blog-images")
      .getPublicUrl(path);

    const range = quill.getSelection(true);

    quill.insertEmbed(range.index, "image", data.publicUrl, "user");

    quill.setSelection(range.index + 1);

    editorStatus.textContent = "Image added successfully.";
  });

  picker.click();
}

// Insert a video using a URL
function insertVideo() {
  const url = prompt("Enter a YouTube video URL:");

  if (!url) return;

  const range = quill.getSelection(true);

  quill.insertEmbed(range.index, "video", url, "user");

  quill.setSelection(range.index + 1);
}

// Apply paragraph formatting
function applyParagraphFormat(format, value) {
  const range = quill.getSelection(true);

  if (!range) return;

  quill.formatLine(range.index, range.length || 1, format, value, "user");
}

// Line spacing
document.getElementById("lineSpacingButton").addEventListener("click", () => {
  const spacing = prompt(
    "Choose line spacing: 1, 1.15, 1.5, 1.75 or 2",
    "1.5"
  );

  const allowed = ["1", "1.15", "1.5", "1.75", "2"];

  if (allowed.includes(spacing)) {
    applyParagraphFormat("lineheight", spacing);
  }
});

// Paragraph spacing
document.getElementById("paragraphSpacingButton").addEventListener("click", () => {
  const spacing = prompt(
    "Choose paragraph spacing in pixels: 0, 8, 12, 16, 24 or 32",
    "16"
  );

  const allowed = ["0", "8", "12", "16", "24", "32"];

  if (allowed.includes(spacing)) {
    applyParagraphFormat("paragraphspacing", spacing + "px");
  }
});

// Paragraph shading
document.getElementById("shadingButton").addEventListener("click", () => {
  const color = prompt(
    "Choose shading: #ffffff, #f1f5f9, #fef3c7, #dcfce7, #dbeafe or #fce7f3",
    "#f1f5f9"
  );

  const allowed = [
    "#ffffff",
    "#f1f5f9",
    "#fef3c7",
    "#dcfce7",
    "#dbeafe",
    "#fce7f3"
  ];

  if (allowed.includes((color || "").toLowerCase())) {
    applyParagraphFormat("paragraphshading", color.toLowerCase());
  }
});

// Insert a table
document.getElementById("tableButton").addEventListener("click", () => {
  const table = quill.getModule("table");

  if (!table || typeof table.insertTable !== "function") {
    editorStatus.textContent =
      "Table support is not available in this Quill editor yet.";
    return;
  }

  const rows = Number(prompt("How many rows?", "2"));
  const columns = Number(prompt("How many columns?", "2"));

  if (
    Number.isInteger(rows) &&
    Number.isInteger(columns) &&
    rows >= 1 &&
    rows <= 10 &&
    columns >= 1 &&
    columns <= 10
  ) {
    table.insertTable(rows, columns);
  }
});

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
      editorStatus.textContent =
        "Image upload failed: " + uploadError.message;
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
