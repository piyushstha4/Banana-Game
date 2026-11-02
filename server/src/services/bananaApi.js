import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const BANANA_API_URL = process.env.BANANA_API_URL || 'https://marcconrad.com/uob/banana/api.php';
const API_TIMEOUT_MS = parseInt(process.env.API_TIMEOUT_MS) || 5000;

export const fetchBananaPuzzle = async () => {
  try {
    const response = await axios.get(BANANA_API_URL, {
      timeout: API_TIMEOUT_MS,
      headers: {
        'Accept': 'application/json'
      }
    });
    
    // API returns { question: imageUrl, solution: number }
    if (!response.data || !response.data.question) {
      throw new Error('Invalid puzzle response from API');
    }
    
    return {
      question: response.data.question,
      solution: response.data.solution,
      puzzleId: `puzzle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  } catch (error) {
    console.error('Banana API error:', error.message);
    throw new Error('Failed to fetch puzzle from Banana API');
  }
};
