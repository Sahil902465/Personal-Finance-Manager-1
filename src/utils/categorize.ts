import type { CategorySuggestion, TransactionType } from '@/types';

const EXPENSE_RULES: Array<{ category: string; keywords: string[] }> = [
  {
    category: 'Food',
    keywords: [
      'grocery', 'groceries', 'bigbasket', 'blinkit', 'zepto', 'instamart', 'swiggy', 'zomato',
      'lunch', 'dinner', 'breakfast', 'coffee', 'cafe', 'restaurant', 'pizza', 'burger', 'bakery',
      'snacks', 'canteen', 'supermarket', 'milk', 'tea', 'dining', 'starbucks', 'domino', 'food',
    ],
  },
  {
    category: 'Transportation',
    keywords: [
      'uber', 'ola', 'rapido', 'metro', 'bus', 'train', 'irctc', 'flight', 'fuel', 'petrol',
      'diesel', 'cab', 'taxi', 'auto', 'parking', 'toll', 'commute', 'railway', 'airline', 'ticket',
    ],
  },
  {
    category: 'Bills',
    keywords: [
      'electricity', 'water', 'wifi', 'broadband', 'internet', 'mobile', 'recharge', 'postpaid',
      'prepaid', 'gas', 'rent', 'maintenance', 'utility', 'utilities', 'jio', 'airtel', 'bill',
      'emi', 'insurance', 'fiber',
    ],
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'shoes', 'clothes', 'shirt', 'jeans', 'wardrobe',
      'gift', 'earbuds', 'laptop', 'phone', 'watch', 'bag', 'furniture', 'mall', 'store', 'accessories',
      'electronics', 'nike', 'adidas', 'zara', 'ikea',
    ],
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie', 'cinema', 'netflix', 'spotify', 'prime', 'hotstar', 'youtube', 'concert', 'game',
      'gaming', 'bowling', 'club', 'party', 'streaming', 'pvr', 'inox', 'bookmyshow', 'subscription',
    ],
  },
  {
    category: 'Healthcare',
    keywords: [
      'doctor', 'hospital', 'clinic', 'pharmacy', 'medicine', 'medical', 'dental', 'dentist',
      'health', 'checkup', 'lab', 'test', 'apollo', 'pharmeasy', '1mg', 'therapy', 'gym', 'fitness',
    ],
  },
  {
    category: 'Education',
    keywords: [
      'course', 'udemy', 'coursera', 'book', 'books', 'textbook', 'tuition', 'college', 'school',
      'exam', 'fee', 'fees', 'workshop', 'seminar', 'certification', 'class', 'library', 'stationery',
    ],
  },
];

const INCOME_RULES: Array<{ category: string; keywords: string[] }> = [
  {
    category: 'Salary',
    keywords: ['salary', 'payroll', 'paycheck', 'stipend', 'bonus', 'wage', 'wages', 'ctc', 'employer'],
  },
  {
    category: 'Freelancing',
    keywords: ['freelance', 'upwork', 'fiverr', 'client', 'project', 'gig', 'logo', 'design', 'contract', 'milestone'],
  },
  {
    category: 'Business',
    keywords: ['business', 'consulting', 'retainer', 'invoice', 'sales', 'revenue', 'store', 'profit', 'dividend', 'interest'],
  },
  {
    category: 'Pocket Money',
    keywords: ['pocket', 'allowance', 'parents', 'mom', 'dad', 'family', 'gift', 'cashback', 'refund'],
  },
];

export function suggestCategoryLocally(
  title: string,
  description: string,
  type: TransactionType
): CategorySuggestion | null {
  const haystack = `${title} ${description}`.toLowerCase().trim();
  if (haystack.length < 2) return null;

  const rules = type === 'income' ? INCOME_RULES : EXPENSE_RULES;

  for (const rule of rules) {
    for (const kw of rule.keywords) {
      const regex = new RegExp(`\\b${kw}`, 'i');
      if (regex.test(haystack)) {
        return {
          category: rule.category,
          confidence: 'high',
          reason: `Matched keyword "${kw}"`,
          source: 'local',
        };
      }
    }
  }
  return null;
}
