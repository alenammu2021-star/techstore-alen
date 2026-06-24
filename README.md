# Tech Store E-Commerce Marketplace - Technical Documentation

Welcome to the technical documentation for the **Tech Store E-Commerce Marketplace** project. This project is a production-grade, highly available full-stack MERN (MongoDB, Express, React, Node.js) web application built during our summer internship.

The application serves as a decentralized online gadget retail hub, separating operations between standard buyer/seller client sessions and an administrative command back office. It features a modern, glassmorphic layout and a resilient database failover architecture.

---

## Table of Contents
1. [Key Features](#1-key-features)
2. [Technology Stack](#2-technology-stack)
3. [System Architecture](#3-system-architecture)
4. [High-Availability Database Proxy (Failover Layer)](#4-high-availability-database-proxy-failover-layer)
5. [Environment Configurations (.env)](#5-environment-configurations-env)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Installation and Local Setup](#7-installation-and-local-setup)
8. [Development Team](#8-development-team)

---

## 1. Key Features

### Client User Features
*   **Authentication & Session Management:** Password hashing via `bcryptjs` and stateless session tracking using JSON Web Tokens (JWT) stored in the browser's `localStorage`.
*   **Dynamic Gadget Directory:** Browse and filter tech gadgets by category and regional locations, with instant search keyword indexing.
*   **Persistent Shopping Basket:** Add, remove, and modify quantities of products in a local-storage synchronized cart context.
*   **Checkout & Mock Payments:** A multi-step billing and shipping checkout system with integrated card validation checking card lengths, CVV sizes, and simulated gateway decline outcomes (such as cards ending with `0000`).
*   **User Profiles:** Customized contact parameters, shipping destinations, and dynamic profile picture integrations.
*   **Merchant Listings:** Create and delete self-owned gadget listings with file upload support for device images.

### Administrative Features
*   **Aggregate KPIs Dashboard:** Real-time metrics counting registered users, active marketplace items, transaction registries, and aggregating total sales volumes.
*   **User Account Moderator:** Browse the global registry of platform users and toggle account suspension flags (suspended users are immediately logged out and blocked via Express middlewares).
*   **Orders Registry:** View all orders and payment logs.

---

## 2. Technology Stack

### Backend Application Server
*   **Runtime Engine:** Node.js (tested under v24.16.0)
*   **Application Framework:** Express.js (v4.19.2)
*   **Database ODM:** Mongoose (v8.3.1)
*   **Upload Processor:** Multer (v1.4.5-lts.1)
*   **Security & Encryption:** JSON Web Tokens (v9.0.2) & BcryptJS (v2.4.3)
*   **Cross-Origin Utility:** CORS (v2.8.5)

### Frontend Client Application
*   **Build Bundler:** Vite (v8.0.12)
*   **SPA Framework:** ReactJS (v19.2.6) & React DOM (v19.2.6)
*   **Client Routing:** React Router DOM (v7.17.0)
*   **Vector Icons:** Lucide React (v1.17.0)
*   **Styling Rules:** Pure Vanilla CSS variables and glassmorphic layers (no external framework dependency)

---

## 3. System Architecture

The application is built on a decoupled, modular client-server architecture:

```mermaid
graph TD
    ClientSPA[React Client SPA] <--> |REST API / JWT Auth| ExpressAPI[Express Server API]
    ExpressAPI <--> ModelProxy[Model Proxy Abstraction]
    ModelProxy <--> |Primary Connection| MongoDB[MongoDB Atlas Cloud]
    ModelProxy <--> |Fallback Connection| JSONDb[Local File db.json]
```

*   **Frontend Client SPA:** Handles user interactions, routing, session persistence, and state distribution via the React Context API (`AppContext.jsx`).
*   **Backend REST API:** Implements modular router paths separating concerns for authorization, product catalog, orders, and admin controls. Middeleware chains enforce token validation (`protect`) and check roles (`adminOnly`).
*   **Database Layers:** Queries are routed through a dynamic model proxy wrapper that abstracts the primary MongoDB connection and integrates a local JSON file CRUD fallback engine.

---

## 4. High-Availability Database Proxy (Failover Layer)

To handle connection losses to primary cloud databases, we designed a resilient fallback layer in the backend:

1.  **Connectivity Audit (`db.js`):** On server startup, the database connector tries to hook into the `MONGODB_URI` string. If connection fails or the URI is absent, it logs a warning and flags `dbState.isOffline = true`.
2.  **Mongoose Proxy (`modelFactory.js`):** Intercepts database model operations (`find`, `findOne`, `create`, etc.) and redirects requests dynamically based on the connection state:
    *   **Online Mode:** Proxies requests directly to standard Mongoose models mapping to MongoDB Atlas collections.
    *   **Offline Mode:** Redirects queries to `dbFallback.js` which performs local file operations (read, filter, save) on the fallback `data/db.json` database.
3.  **JSON CRUD Parser (`dbFallback.js`):** Replicates MongoDB query filters (supports regex keyword search, location parameters, and roles evaluations) and wraps document records with custom Mongoose method copies (like `.save()`) to ensure full operational compatibility with controllers.

---

## 5. Environment Configurations (.env)

Define these parameters inside the backend's `.env` configuration file:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/techstore
JWT_SECRET=tech_store_secret_key_123
NODE_ENV=development
```

---

## 6. API Endpoints Reference

| Category | HTTP Method | Route path | Access Level | Description |
| :--- | :---: | :--- | :---: | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Registers a new user client account |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticates credentials and returns token |
| **Auth** | `GET` | `/api/auth/profile` | Private | Retrieves logged-in profile configuration |
| **Auth** | `PUT` | `/api/auth/profile` | Private | Updates profile details (locked for Admin) |
| **Products** | `GET` | `/api/products` | Public | Queries gadget listings using query filters |
| **Products** | `GET` | `/api/products/:id` | Public | Fetches detailed parameters for a gadget |
| **Products** | `POST` | `/api/products` | Private | Uploads image file and creates gadget listing |
| **Products** | `DELETE` | `/api/products/:id` | Private | Removes listing (restricted to seller/admin) |
| **Orders** | `POST` | `/api/orders` | Private | Submits payment cards and logs order details |
| **Orders** | `GET` | `/api/orders/myorders` | Private | Compiles checkout logs of active user |
| **Admin** | `GET` | `/api/admin/stats` | Admin | Fetches global platform metrics and revenue |
| **Admin** | `GET` | `/api/admin/users` | Admin | Retrieves lists of registered profiles |
| **Admin** | `GET` | `/api/admin/orders` | Admin | Retrieves list of all store transactions |
| **Admin** | `PUT` | `/api/admin/users/:id/suspend` | Admin | Toggles user account suspensions |

---

## 7. Installation and Local Setup

1.  **Install dependencies across workspace scopes:**
    ```bash
    npm run install:all
    ```
2.  **Configure Environment parameters:**
    Create a `.env` file in the `back end/` directory using the `.env.example` template.
3.  **Boot the system concurrently:**
    ```bash
    npm run dev
    ```
    This script boots the Node/Express backend on port `5000` and the Vite React client on port `5173` concurrently.
4.  **Seed accounts validation:**
    The system automatically seeds initial accounts if the collections are empty:
    *   **Client Account:** `alen@techstore.com` / `client123`
    *   **Admin Account:** `admin@techstore.com` / `admin123`

---

## 8. Development Team

This project was built during the Summer Internship by:
*   **Alen P Siju**
*   **Alex Manoj**
*   **Gowrymol KS**
*   **Adhil Rasheed**
*   **Ibrahim S**

*Institution:* **Yuvakshetra Institute of Management Studies (YIMS)**  
*Date of Submission:* **25-6-2026**
