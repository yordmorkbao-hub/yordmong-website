VICARINDA WEBSITE - START HERE

FILES
- index.html: public website
- style.css: design and responsive layout
- app.js: public blog loading and theme mode
- admin.html: private blog dashboard
- admin.js: login and blog management
- config.js: your Supabase project settings
- supabase-setup.sql: database and image-storage setup

STEP 1 - CREATE A SUPABASE PROJECT
1. Go to https://supabase.com/ and create an account/project.
2. In your project, open Project Settings > API (or Data API / API Keys depending on the dashboard).
3. Copy the Project URL and the anon/public key.
4. Put them into config.js, replacing the two YOUR_... values.
5. Never use or share the service_role/secret key in website code.

STEP 2 - CREATE THE DATABASE
1. In Supabase, open SQL Editor.
2. Open supabase-setup.sql from this folder.
3. Copy all its SQL and run it in SQL Editor.
4. This creates the blogs table, security rules and blog-images storage bucket.

STEP 3 - CREATE YOUR ADMIN LOGIN
1. In Supabase, open Authentication > Users.
2. Add a user with your own email and a strong password.
3. Use that email and password at yourwebsite/admin.html.
4. Keep the admin password private.

STEP 4 - TEST ON YOUR COMPUTER
1. Open this folder in VS Code.
2. Install the "Live Server" extension if you do not already have it.
3. Right-click index.html and choose "Open with Live Server".
4. Visit /admin.html to sign in and publish a test blog.

STEP 5 - PUBLISH ONLINE
You can deploy the static website folder using GitHub Pages, Netlify or Vercel.
After deployment, your Supabase database and image storage stay online.
Do not publish private passwords or the Supabase service_role key.

CUSTOMIZE
- Replace the profile image at assets/profile-placeholder.svg with your own photo (keep the same filename).
- Update Facebook and YouTube links in index.html.
- Edit project names and links in index.html.
- Change colours in the :root section at the top of style.css.

NOTE
This is a starter version. Before a public launch, consider adding spam protection, backups, a custom domain and a more complete admin experience.
