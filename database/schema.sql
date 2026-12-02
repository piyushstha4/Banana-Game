CREATE DATABASE IF NOT EXISTS banana_game CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE banana_game;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_username (username)
) ENGINE=InnoDB;

-- Games table
CREATE TABLE IF NOT EXISTS games (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  -- Timed mode is the only supported mode. Legacy modes are ignored by the leaderboard.
  mode ENUM('timed') NOT NULL DEFAULT 'timed',
  score INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  incorrect_answers INT NOT NULL DEFAULT 0,
  total_attempts INT NOT NULL DEFAULT 0,
  accuracy DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  best_streak INT NOT NULL DEFAULT 0,
  duration_seconds INT DEFAULT 0,
  status ENUM('active','completed','abandoned') NOT NULL DEFAULT 'active',
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_games_user_id (user_id),
  INDEX idx_games_status (status),
  INDEX idx_games_mode (mode)
) ENGINE=InnoDB;

-- Game attempts table
CREATE TABLE IF NOT EXISTS game_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  game_id INT NOT NULL,
  user_id INT NOT NULL,
  puzzle_session_id VARCHAR(64) NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  points_awarded INT NOT NULL DEFAULT 0,
  time_taken_seconds INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_attempts_game_id (game_id),
  INDEX idx_attempts_user_id (user_id),
  INDEX idx_attempts_puzzle_session (puzzle_session_id)
) ENGINE=InnoDB;
