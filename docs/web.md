# KRIYOMA Web — Public portal and admin

The public website and the admin panel are their own version. They are not part of V5. V5 is the vision service: one camera frame in, person detections out.

This version is the Next.js site in `frontend-server`.

## Public portal

Open http://localhost:3000. The header links open separate pages:

| Page | Address |
| --- | --- |
| Home | http://localhost:3000 |
| Vision | http://localhost:3000/vision |
| Sensor | http://localhost:3000/sensor |
| Acoustic | http://localhost:3000/acoustic |
| Core | http://localhost:3000/core |
| About | http://localhost:3000/about |
| Our Vision | http://localhost:3000/our-vision |
| Contact | http://localhost:3000/contact |

Explore Our Vision on the home page opens Our Vision. That page tells what KRIYOMA is. The version list stays in the repository README.

Each page uses the layout from the design sheet: a headline and short list on the left, with the matching Full HD artwork filling the page behind it.

| Section | What it presents |
| --- | --- |
| Hero | The KRIYOMA name, “Intelligent Systems for the Physical World,” and “Observe. Analyze. Understand.” |
| About KRIYOMA | What is being built, and why physical signals belong in one platform |
| Technology divisions | Vision, Sensor, Acoustic, and Core |
| Innovation areas | Physical AI, Edge AI, Computer Vision, Sensor Fusion, and Multimodal Intelligence |
| Our approach | Research, Experiment, Engineer, Build |
| Footer | The brand, GitHub, LinkedIn, and contact |

GitHub points at https://github.com/rajnesh108/kriyoma. Contact opens a page with the email rajnesh.thakur0409@gmail.com and the LinkedIn profile. The public footer does not link to admin.

## Admin panel

Sign in at http://localhost:3000/admin.

| Field | Value |
| --- | --- |
| Login | `admin` |
| Password | `kriyoma` |

A matching login opens the admin dashboard at http://localhost:3000/admin/dashboard. That dashboard is the V3 view of sites, devices, events, and incidents. A wrong password stays on the sign-in page. Opening the dashboard without a sign-in returns to the login.

## Run it

```powershell
npm run dev:web
```

The site listens on http://localhost:3000. The admin dashboard also needs the API on port 4100.
