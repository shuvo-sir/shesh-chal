export interface Riddle {
  id: string;
  correctIndex: number;
  questionBn: string;
  questionEn: string;
  optionsBn: string[];
  optionsEn: string[];
}

export const RIDDLES: Riddle[] = [
  {
    id: 'q-bd-capital',
    correctIndex: 1,
    questionBn: 'বাংলাদেশের রাজধানীর নাম কী?',
    questionEn: 'What is the capital of Bangladesh?',
    optionsBn: ['চট্টগ্রাম', 'ঢাকা', 'খুলনা', 'রাজশাহী'],
    optionsEn: ['Chittagong', 'Dhaka', 'Khulna', 'Rajshahi'],
  },
  {
    id: 'q-bn-alphabet',
    correctIndex: 0,
    questionBn: 'বাংলা বর্ণমালায় স্বরবর্ণ কতটি?',
    questionEn: 'How many vowel letters are in the Bangla alphabet?',
    optionsBn: ['১১', '৯', '১৩', '৭'],
    optionsEn: ['11', '9', '13', '7'],
  },
  {
    id: 'q-math-7x8',
    correctIndex: 2,
    questionBn: '৭ × ৮ = কত?',
    questionEn: 'What is 7 × 8?',
    optionsBn: ['৪৮', '৫৬', '৫৪', '৬৩'],
    optionsEn: ['48', '56', '54', '63'],
  },
  {
    id: 'q-sci-water',
    correctIndex: 1,
    questionBn: 'পানির রাসায়নিক সংকেত কী?',
    questionEn: 'What is the chemical formula of water?',
    optionsBn: ['CO₂', 'H₂O', 'O₂', 'NaCl'],
    optionsEn: ['CO₂', 'H₂O', 'O₂', 'NaCl'],
  },
  {
    id: 'q-geo-longest',
    correctIndex: 3,
    questionBn: 'বাংলাদেশের দীর্ঘতম নদী কোনটি?',
    questionEn: 'Which is the longest river in Bangladesh?',
    optionsBn: ['পদ্মা', 'মেঘনা', 'কর্ণফুলী', 'ব্রহ্মপুত্র (যমুনা)'],
    optionsEn: ['Padma', 'Meghna', 'Karnaphuli', 'Brahmaputra (Jamuna)'],
  },
];
