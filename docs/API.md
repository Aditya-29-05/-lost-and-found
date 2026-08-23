# Lost & Found — API Specification

## 1. Base URL

Development:

http://localhost:5000/api

Production:

The production URL will be configured through environment variables.

---

# 2. API Response Format

Successful response:

{
  "success": true,
  "message": "Operation successful",
  "data": {}
}

Error response:

{
  "success": false,
  "message": "Error message"
}

The backend should use appropriate HTTP status codes.

---

# 3. Authentication APIs

## Register User

POST /api/auth/register

### Request Body

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}

### Requirements

- Validate all fields.
- Check whether email already exists.
- Hash password using bcrypt.
- Create user.
- Do not return password.
- Return authentication information according to the authentication strategy.

---

## Login User

POST /api/auth/login

### Request Body

{
  "email": "john@example.com",
  "password": "password123"
}

### Requirements

- Validate email and password.
- Find user.
- Compare password using bcrypt.
- Generate JWT.
- Return authenticated user information.
- Never return the password.

---

## Get Current User

GET /api/auth/me

### Authentication

Required.

### Requirements

Return the currently authenticated user's information.

---

## Logout

POST /api/auth/logout

### Authentication

Required.

The implementation must invalidate/remove the authentication session according to the chosen JWT strategy.

---

# 4. Item APIs

## Get All Items

GET /api/items

### Authentication

Not required.

### Query Parameters

Possible parameters:

- type
- category
- location
- status
- keyword
- page
- limit

Example:

GET /api/items?type=LOST&category=Electronics

---

## Get Single Item

GET /api/items/:id

### Authentication

Not required.

### Requirements

Return complete item information and safe poster information.

Do not return the poster's password.

---

## Create Item

POST /api/items

### Authentication

Required.

### Request

Use multipart/form-data when an image is uploaded.

Fields:

- title
- description
- type
- category
- location
- date
- image

### Requirements

- Validate input.
- Verify authentication.
- Associate the item with the authenticated user.
- Upload image to Cloudinary if provided.
- Store Cloudinary URL.
- Default status to ACTIVE.

---

## Update Item

PUT /api/items/:id

### Authentication

Required.

### Requirements

- Verify the item exists.
- Verify the authenticated user owns the item.
- Validate updated fields.
- Allow image replacement if implemented.
- Do not allow changing the item's owner.

---

## Delete Item

DELETE /api/items/:id

### Authentication

Required.

### Requirements

- Verify the item exists.
- Verify ownership.
- Delete the item.
- Handle associated image cleanup if implemented.

---

## Resolve Item

PATCH /api/items/:id/resolve

### Authentication

Required.

### Requirements

- Verify item ownership.
- Change status from ACTIVE to RESOLVED.

---

# 5. User APIs

## Get User Profile

GET /api/users/profile

### Authentication

Required.

Return the authenticated user's profile.

---

## Update User Profile

PUT /api/users/profile

### Authentication

Required.

Possible fields:

- name
- phone
- profileImage

Users must not be allowed to change their role through this API.

---

## Get My Items

GET /api/users/my-items

### Authentication

Required.

Return items created by the authenticated user.

Possible filters:

- type
- status

---

# 6. Search API

## Search Items

GET /api/items/search

### Query Parameters

- keyword
- type
- category
- location
- status
- date
- page
- limit

Example:

GET /api/items/search?keyword=wallet&type=LOST

The API should support multiple filters together.

---

# 7. Report APIs

## Create Report

POST /api/reports

### Authentication

Required.

### Request Body

{
  "itemId": "ITEM_ID",
  "reason": "This item information appears incorrect."
}

### Requirements

- Verify the item exists.
- Verify the user is authenticated.
- Validate the reason.
- Create report with status PENDING.

---

## Get My Reports

GET /api/reports/my

### Authentication

Required.

Return reports submitted by the authenticated user.

---

# 8. Admin APIs

All admin APIs require:

1. Authentication
2. ADMIN role

---

## Get All Users

GET /api/admin/users

### Authentication

Admin only.

---

## Get All Items

GET /api/admin/items

### Authentication

Admin only.

---

## Delete Any Item

DELETE /api/admin/items/:id

### Authentication

Admin only.

---

## Get All Reports

GET /api/admin/reports

### Authentication

Admin only.

---

## Update Report

PATCH /api/admin/reports/:id

### Authentication

Admin only.

Possible status values:

- PENDING
- REVIEWED
- RESOLVED

---

## Delete User

DELETE /api/admin/users/:id

### Authentication

Admin only.

The backend must prevent unsafe deletion of the currently authenticated administrator when necessary.

---

## Dashboard Statistics

GET /api/admin/stats

### Authentication

Admin only.

Possible statistics:

- Total users
- Total items
- Total lost items
- Total found items
- Active items
- Resolved items
- Pending reports

---

# 9. Authentication Middleware

Protected routes must use authentication middleware.

The middleware must:

1. Read the authentication token.
2. Verify the JWT.
3. Identify the user.
4. Attach authenticated user information to the request.
5. Reject invalid or expired tokens.

---

# 10. Admin Middleware

Admin routes must use an additional authorization middleware.

The middleware must:

1. Verify the user is authenticated.
2. Check the user's role.
3. Allow only ADMIN users.
4. Return 403 Forbidden for normal users.

---

# 11. HTTP Status Codes

Use appropriate status codes.

200 — Successful request

201 — Resource created

400 — Bad request

401 — Authentication required or invalid authentication

403 — Authenticated but not authorized

404 — Resource not found

409 — Conflict

422 — Validation error

500 — Internal server error

---

# 12. API Security

- Validate all request data.
- Sanitize user input where necessary.
- Never expose passwords.
- Never expose JWT secrets.
- Never expose MongoDB credentials.
- Never trust userId received from the client.
- Always obtain the authenticated user from the verified JWT.
- Verify ownership before modifying user-owned resources.
- Verify admin role for admin endpoints.

---

# 13. Pagination

Large item lists should support pagination.

Default:

page = 1

limit = 10

The API should return pagination information when pagination is implemented.

Example:

{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 0,
      "totalPages": 0
    }
  }
}

---

# 14. API Development Rule

Do not implement every endpoint at once.

Implement and test APIs incrementally.

Recommended order:

1. Register
2. Login
3. Current user
4. Item model
5. Create item
6. Get items
7. Get single item
8. Update item
9. Delete item
10. Resolve item
11. Search/filter
12. User profile
13. Reports
14. Admin APIs