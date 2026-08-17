# Lost & Found — Project Specification

## 1. Project Overview

Lost & Found is a web application that allows users to report, search, and recover lost and found items.

The application will connect people who have lost items with people who have found them.

The application must be built using the MERN stack.

---

## 2. Technology Stack

### Frontend

- React.js
- Vite
- JavaScript
- Tailwind CSS

### Backend

- Node.js
- Express.js

### Database

- MongoDB
- Mongoose

### Authentication

- JWT
- bcrypt

### Image Storage

- Cloudinary

### API Testing

- Postman

---

## 3. Application Architecture

The application follows a client-server architecture.

```text
React Frontend
      |
      | HTTP / REST API
      ↓
Node.js + Express Backend
      |
      | Mongoose
      ↓
MongoDB