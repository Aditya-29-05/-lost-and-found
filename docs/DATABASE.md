# Lost & Found — Database Specification

## 1. Database

Database:

MongoDB

ODM:

Mongoose

Database name:

lost_and_found

---

# 2. Collections

The application will initially use three main collections:

1. users
2. items
3. reports

---

# 3. Users Collection

Collection:

users

Purpose:

Stores registered user information.

## User Schema

| Field | Type | Required | Description |
|---|---|---|---|
| _id | ObjectId | Yes | Unique user ID |
| name | String | Yes | User's full name |
| email | String | Yes | User's email address |
| password | String | Yes | Hashed password |
| profileImage | String | No | Profile image URL |
| phone | String | No | Contact number |
| role | String | Yes | USER or ADMIN |
| createdAt | Date | Yes | Account creation date |
| updatedAt | Date | Yes | Last update date |

## Default Values

role:

USER

---

# 4. Items Collection

Collection:

items

Purpose:

Stores all lost and found item posts.

## Item Schema

| Field | Type | Required | Description |
|---|---|---|---|
| _id | ObjectId | Yes | Unique item ID |
| title | String | Yes | Item name/title |
| description | String | Yes | Detailed item description |
| type | String | Yes | LOST or FOUND |
| category | String | Yes | Item category |
| location | String | Yes | Location where item was lost/found |
| date | Date | Yes | Lost/found date |
| image | String | No | Cloudinary image URL |
| status | String | Yes | ACTIVE or RESOLVED |
| userId | ObjectId | Yes | User who created the post |
| createdAt | Date | Yes | Post creation date |
| updatedAt | Date | Yes | Last update date |

---

## Item Type

Allowed values:

- LOST
- FOUND

---

## Item Status

Allowed values:

- ACTIVE
- RESOLVED

Default:

ACTIVE

---

## Item Categories

Initial categories:

- Electronics
- Documents
- Wallet
- Keys
- Bags
- Clothing
- Jewelry
- Books
- Accessories
- Other

The category list should be easy to extend.

---

# 5. Reports Collection

Collection:

reports

Purpose:

Stores reports submitted by users for inappropriate or suspicious items.

## Report Schema

| Field | Type | Required | Description |
|---|---|---|---|
| _id | ObjectId | Yes | Unique report ID |
| itemId | ObjectId | Yes | Reported item |
| reportedBy | ObjectId | Yes | User who submitted report |
| reason | String | Yes | Reason for reporting |
| status | String | Yes | Report status |
| createdAt | Date | Yes | Report creation date |
| updatedAt | Date | Yes | Last update date |

---

## Report Status

Allowed values:

- PENDING
- REVIEWED
- RESOLVED

Default:

PENDING

---

# 6. Relationships

## User → Items

One user can create many items.

Relationship:

User 1 → Many Items

The Item document stores:

userId → User._id

---

## User → Reports

One user can submit many reports.

Relationship:

User 1 → Many Reports

The Report document stores:

reportedBy → User._id

---

## Item → Reports

One item can have multiple reports.

Relationship:

Item 1 → Many Reports

The Report document stores:

itemId → Item._id

---

# 7. Data Validation

The backend must validate:

- Required fields
- Valid email format
- Valid ObjectId values
- Valid item type
- Valid item status
- Valid report status
- Valid category
- Description length
- Title length

---

# 8. Indexes

Indexes should be added where they improve search performance.

Potential indexes:

Users:

- email

Items:

- title
- type
- category
- location
- status
- createdAt

Search indexes should be added only when required.

---

# 9. Security Rules

- Passwords must never be stored as plain text.
- Passwords must be hashed using bcrypt.
- Password fields must not be returned in normal API responses.
- Users can only modify their own items.
- Users cannot change another user's userId.
- Users cannot change their own role through normal profile APIs.
- Only admins can manage users and reports.