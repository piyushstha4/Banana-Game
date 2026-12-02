# Banana Math Puzzle Game Website

A complete, functional, modern, responsive web application for a Banana Math Puzzle Game built with React, Vite, Node.js, Express.js, and MySQL.

## Features

- 🧠 **Brain Training Puzzles** - Solve math puzzles from the Banana API
- 🔐 **User Authentication** - Secure registration and login with JWT
- ⏱️ **Timed Mode** - 60-second games; every completed score is saved to the leaderboard
- 📊 **Statistics Dashboard** - Track your progress and performance
- 🏆 **Leaderboard** - Compete with other players
- 👤 **User Profile** - Manage your account and view history
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🎨 **Modern UI** - Dark theme with banana-themed accents

## Tech Stack

### Frontend
- React.js with Vite
- React Router DOM
- Axios
- Tailwind CSS
- Lucide React
- React Hot Toast

### Backend
- Node.js
- Express.js
- MySQL with mysql2
- JWT Authentication
- bcryptjs
- Express Validator
- Helmet & CORS
- Express Rate Limit

## Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MySQL](https://www.mysql.com/) (v5.7 or higher)
- npm (comes with Node.js)

## Installation & Setup

### 1. Clone or Download the Project
Navigate to the project directory:
```bash
cd BananaGame
```

### 2. Install Dependencies
Install dependencies for both frontend and backend:
```bash
npm run install:all
```

Or install separately:
```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 3. Set Up MySQL Database
1. Start your MySQL server
2. Open MySQL client (mysql, phpMyAdmin, or MySQL Workbench)
3. Create the database and tables by importing the schema:
```sql
source database/schema.sql
```
Or run:
```bash
mysql -u root -p < database/schema.sql
```

### 4. Configure Environment Variables
1. Copy the example environment file:
```bash
cp .env.example .env
```
2. Edit `.env` with your configuration:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=banana_game
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
JWT_EXPIRES_IN=7d
COOKIE_NAME=banana_token
BANANA_API_URL=https://marcconrad.com/uob/banana/api.php
```

**Generate a strong JWT secret:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Start the Application

#### Option 1: Run both server and client together (from root)
```bash
npm run dev
```

#### Option 2: Run separately
**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### 6. Access the Application
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Health Check: http://localhost:5000/api/health

## API Integration

This app uses the [Banana Puzzle API](https://marcconrad.com/uob/banana/) by Marc Conrad:
- Endpoint: `https://marcconrad.com/uob/banana/api.php`
- Response format: `{"question": "image_url", "solution": number}`
- The backend fetches puzzles from this API and validates answers server-side for security
- Puzzle answers are never sent to the frontend before submission

## Game Rules

- **Timed Mode**: every game lasts 60 seconds; the game is completed automatically when the countdown reaches zero
- **Correct Answer**: +10 points
- **Incorrect Answer**: 0 points
- **Skip Puzzle**: 0 points, no penalty
- **Accuracy**: (Correct Answers / Total Attempts) × 100
- **Leaderboard**: only completed timed games are counted
- **Scoring**: All scores and the game duration are calculated and validated on the backend to prevent manipulation

## Security Features

- Passwords hashed with bcrypt (10 rounds)
- JWT authentication stored in HttpOnly cookies
- Rate limiting on authentication endpoints
- CORS protection
- Helmet security headers
- Server-side answer validation
- Protection against duplicate submissions
- Generic error messages for authentication
- Parameterized SQL queries (SQL injection protection)

## Troubleshooting

### Database Connection Issues
- Ensure MySQL is running
- Check your database credentials in `.env`
- Verify the database `banana_game` exists
- Check if MySQL port is correct (default 3306)

### Port Already in Use
- Change PORT in `.env` for backend
- Change port in `client/vite.config.js` for frontend

### API Issues
- The Banana API is external; if it's down, the game may have issues fetching puzzles
- Check your internet connection
- Look at server logs for specific error messages

### CORS Issues
- Ensure `CLIENT_URL` in `.env` matches your frontend URL
- Check that both servers are running

## Project Structure

```
banana-game/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React contexts
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   └── App.jsx
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/     # Custom middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   └── app.js
│   └── package.json
├── database/
│   └── schema.sql          # Database schema
├── .env.example
└── README.md
```

## Testing

Run tests:
```bash
# Server tests
cd server
npm test

# Client tests
cd client
npm test
```

## Contributing

This is a complete project built as specified. Feel free to extend it with additional features!

## License

This project is for educational purposes.
