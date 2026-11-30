# 🎒 Campus Lost & Found Portal

A web-based Campus Lost & Found Portal designed to help students report missing belongings, post found items, and reconnect lost possessions with their owners through a secure and organized platform.

## ✨ Features

### 👤 User Authentication
- Student registration and login.
- Secure authentication and protected access.
- Role-based access for students and administrators.

### 📦 Lost & Found Listings
- Report missing and found items.
- Add item name, category, description, location, date and image.
- Browse Missing and Found listings.
- Found item reports require admin approval before appearing publicly.

### 🔎 Search and Browse
- Browse reported items.
- Search and explore listings.

### 🤝 Claim Management
- Submit claims for listed items.
- Review received claims.
- Approve or reject claims.
- Manage contact-sharing permissions.

### 🔔 Notifications and Messaging
- Notifications for relevant activities.
- Messaging and contact-sharing functionality to help users coordinate item recovery.

### 🛡️ Admin Dashboard
- Dashboard statistics.
- Review pending Found item submissions.
- Approve or reject Found reports.
- Restricted admin access.

## 🛠️ Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT
- **Other:** REST APIs

## 📁 Project Structure

```text
campus-lost-and-found/
├── public/
│   ├── css/
│   ├── js/
│   ├── images/
│   ├── admin.html
│   ├── index.html
│   └── reset-password.html
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   └── routes/
├── utils/
├── scripts/
├── server.js
├── package.json
└── .env.example
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/campus-lost-and-found.git
cd campus-lost-and-found
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root and configure the required environment variables using `.env.example` as a reference.

### 4. Start the server

```bash
node server.js
```

### 5. Open the application

Open the application in your browser at:

```text
http://localhost:5000
```

## 🔐 Security

- Protected routes and authentication.
- Role-based authorization.
- Restricted admin access.
- Environment variables for sensitive configuration.
- Private contact-sharing workflow.

## 🎯 Project Objective

The objective of this project is to provide a centralized digital platform for a campus community to report missing and found belongings, manage claims securely, and simplify the process of returning lost items to their rightful owners.

---

**Campus Lost & Found Portal** — Helping belongings find their way home. ♡
