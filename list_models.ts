import axios from 'axios';
import * as dotenv from 'dotenv';
dotenv.config();

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log('Using Key:', apiKey?.substring(0, 5) + '...');
  
  try {
    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`
    );

    const modelNames = response.data.models.map((m: any) => m.name);
    console.log('AVAILABLE MODELS:');
    console.log(JSON.stringify(modelNames, null, 2));
  } catch (error: any) {
    console.error('FAILED TO LIST MODELS:', error.response?.data || error.message);
  }
}

listModels();
