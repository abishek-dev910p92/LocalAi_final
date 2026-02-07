# LocalAI Backend (Node.js + Express + MySQL)

## Architecture
- Express app with modular routes for auth, incidents, media, comments, reactions
- MySQL connection pool via mysql2/promise
- JWT authentication middleware for protected endpoints
- Multer for file uploads stored under `backend/uploads/`
- Optional Socket.IO broadcasts for incident creation

## Environment
Create `.env` in `backend/`:
```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=localai
JWT_SECRET=supersecretkey
```

## Run Locally
```
cd backend
npm install
npm run dev
```

## API Overview

### Auth
- POST /api/auth/register
  - Headers: Content-Type: application/json
  - Body:
    ```json
    { "email": "user@example.com", "password": "StrongP@ss123", "name": "Jane Doe" }
    ```
  - 201:
    ```json
    { "id": "uuid", "email": "user@example.com", "name": "Jane Doe" }
    ```

- POST /api/auth/login
  - Body:
    ```json
    { "email": "user@example.com", "password": "StrongP@ss123" }
    ```
  - 200:
    ```json
    { "token": "JWT_TOKEN", "user": { "id": "uuid", "email": "user@example.com", "name": "Jane Doe", "role": "user" } }
    ```

### Incidents
- POST /api/incidents
  - Headers: Authorization: Bearer JWT
  - Body:
    ```json
    {
      "title": "Road Flooding",
      "description": "Severe flooding at Main St",
      "category_id": "uuid",
      "location_id": "uuid",
      "audio_path": null,
      "cover_image_path": null,
      "video_path": null,
      "incedent_file": null
    }
    ```
  - 201: Incident object (includes resolved `location` and `category`)
  - 400: Validation errors (including unknown category/location IDs)

- GET /api/incidents?category_id=uuid&location_id=uuid&page=1&limit=10
  - 200:
    ```json
    {
      "items": [
        {
          "id": "uuid",
          "title": "Road Flooding",
          "category_id": "uuid",
          "location_id": "uuid",
          "location": { "id": "uuid", "city": "Austin", "name": "Downtown", "...": "..." },
          "category": { "id": "uuid", "name": "Traffic", "...": "..." }
        }
      ],
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
    ```

- GET /api/incidents/:id
  - 200: Incident object including optional audio_path, cover_image_path, video_path, incedent_file, plus resolved `location` and `category`
  - 404: { "message": "Incident not found" }

- PUT /api/incidents/:id
  - Headers: Authorization: Bearer JWT
  - Body:
    ```json
    { "title": "Updated title", "description": "Updated description" }
    ```
  - 200: Updated incident (includes resolved `location` and `category`)
  - 400: Validation errors (including unknown category/location IDs)
  - 403: Forbidden

- DELETE /api/incidents/:id
  - Headers: Authorization: Bearer JWT
  - 200: { "success": true }
  - 403: Forbidden

### Media
- POST /api/incidents/:id/media
  - Headers: Authorization: Bearer JWT
  - Form-Data:
    - Key: `media` (type: file) multiple files allowed
  - 201:
    ```json
    { "uploaded": [ { "id":"uuid", "type":"image", "path":"uploads/filename.jpg" } ] }
    ```

### Comments
- POST /api/incidents/:id/comments
  - Headers: Authorization: Bearer JWT
  - Body:
    ```json
    { "text": "Stay safe everyone!" }
    ```
  - 201: Comment object

- GET /api/incidents/:id/comments
  - 200: Array of comments with author names

### Reactions
- POST /api/incidents/:id/reactions
  - Headers: Authorization: Bearer JWT
  - Body:
    ```json
    { "type": "like" }
    ```
  - 201: Reaction object
  - 409: Already reacted

### Contact Us
- POST /api/contact
  - Headers: Authorization: Bearer JWT, Content-Type: application/json
  - Body:
    ```json
    {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "subject": "Inquiry",
      "message": "This is a test message."
    }
    ```
  - 201:
    ```json
    {
      "id": "uuid",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "subject": "Inquiry",
      "message": "This is a test message.",
      "status": "new",
      "created_at": "timestamp"
    }
    ```
  - 400: Validation error
  - 401: Unauthorized
  - 500: Internal server error

## Troubleshooting
- **404 Not Found on /api/contact**:
  - Verify that the `contactRoutes` are correctly imported and used in `src/routes.js`.
  - Ensure the `contact` module and its `routes.js` file exist.
  - Check that the server is running and the request is being made to the correct port.


## Notes
- Uses existing schema tables with id as CHAR(36) UUIDs
- All queries use prepared statements
- Ownership checks enforce user/admin permissions
 - Optional media-related fields on incidents:
   - audio_path, cover_image_path, video_path, incedent_file
   - Stored as opaque strings and returned as-is in API responses
   - Recommended schema migration:
     ```sql
     ALTER TABLE incidents
       ADD COLUMN video_path VARCHAR(1024) NULL AFTER cover_image_path,
       ADD COLUMN incedent_file VARCHAR(1024) NULL AFTER video_path;
     ```
